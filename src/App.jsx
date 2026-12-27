import React, { useEffect, useMemo, useState } from 'react';
import LandingPage from './components/LandingPage';
import StudioDashboard from './components/StudioDashboard';
import FileDropModal from './components/FileDropModal';
import {
  analyzeDataset,
  detectSchema,
  downloadBlob,
  parseUploadedFile,
} from './lib/analyticsEngine';
import { analyzeMonthlyPnL, detectPnLColumns } from './lib/pnlEngine';
import {
  deleteFolder,
  exportFoldersBackupJSON,
  generateBlankTemplateCSV,
  loadAllFolders,
  parseFoldersBackupFile,
  saveFolder,
} from './lib/storage';

function initColumns(rows) {
  const schema = detectSchema(rows);
  const detected = detectPnLColumns(schema.numericCols);
  return {
    schema,
    dateCol: schema.recommendedDate,
    metricCol: schema.recommendedMetric,
    categoryCol: schema.recommendedCategory || '',
    profitCol: detected.profitCol,
    revenueCol: detected.revenueCol || schema.recommendedMetric,
    expenseCol: detected.expenseCol,
  };
}

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [view, setView] = useState('landing'); // 'landing' | 'studio'
  const [initialTab, setInitialTab] = useState('folders');

  // 100% REAL saved folders persisted in IndexedDB — ZERO demo/sample datasets
  const [savedFolders, setSavedFolders] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [dataset, setDataset] = useState(null);
  const [currencyOverride, setCurrencyOverride] = useState('₹');
  const [dateCol, setDateCol] = useState('');
  const [metricCol, setMetricCol] = useState('');
  const [categoryCol, setCategoryCol] = useState('');
  const [profitCol, setProfitCol] = useState('');
  const [revenueCol, setRevenueCol] = useState('');
  const [expenseCol, setExpenseCol] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sensitivity, setSensitivity] = useState(1.2);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadModalMode, setUploadModalMode] = useState('upload');
  const [postUploadTab, setPostUploadTab] = useState('folders');
  const [isParsing, setIsParsing] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  // Load real saved folders from IndexedDB on startup
  useEffect(() => {
    let active = true;
    loadAllFolders().then((folders) => {
      if (!active) return;
      setSavedFolders(folders);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const activateFolder = (folderObj, targetTab = 'folders') => {
    if (!folderObj || !folderObj.rows?.length) return;
    const cols = initColumns(folderObj.rows);
    setDataset(folderObj);
    setCurrencyOverride(folderObj.currency !== undefined ? folderObj.currency : '₹');
    setDateCol(folderObj.defaultDateCol || cols.dateCol);
    setMetricCol(folderObj.defaultMetric || cols.metricCol);
    setCategoryCol(
      folderObj.defaultCategoryCol !== undefined ? folderObj.defaultCategoryCol : cols.categoryCol
    );
    setProfitCol(cols.profitCol);
    setRevenueCol(cols.revenueCol);
    setExpenseCol(cols.expenseCol);
    setSelectedCategory('ALL');
    setUploadError('');
    setUploadModalOpen(false);
    setInitialTab(targetTab);
    setView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenFolderById = (id, targetTab = 'folders') => {
    const found = savedFolders.find((f) => f.id === id);
    if (found) activateFolder(found, targetTab);
  };

  const handleDeleteFolder = async (id) => {
    await deleteFolder(id);
    const next = savedFolders.filter((f) => f.id !== id);
    setSavedFolders(next);
    if (dataset?.id === id) {
      if (next.length > 0) {
        activateFolder(next[0], 'folders');
      } else {
        setDataset(null);
        setView('landing');
      }
    }
  };

  const persistAndOpen = async (folderObj, targetTab = 'folders') => {
    const saved = await saveFolder(folderObj);
    setSavedFolders((prev) => [saved, ...prev.filter((d) => d.id !== saved.id)]);
    activateFolder(saved, targetTab);
  };

  const handleFileSelected = async (file, targetTab = 'folders') => {
    setUploadError('');
    setIsParsing(true);
    try {
      const parsed = await parseUploadedFile(file);
      const schema = detectSchema(parsed.rows);
      if (!schema.numericCols.length) {
        throw new Error(
          'No numeric columns detected. Please include numeric columns such as Revenue, Cost, Profit, Sales, or Units.'
        );
      }
      await persistAndOpen(
        {
          id: `folder-${Date.now()}`,
          name: parsed.name,
          badge: 'Real Data',
          currency: '₹',
          defaultDateCol: schema.recommendedDate,
          defaultMetric: schema.recommendedMetric,
          defaultCategoryCol: schema.recommendedCategory || '',
          rows: parsed.rows,
        },
        targetTab
      );
    } catch (err) {
      setUploadError(
        err.message || 'Could not process this file. Please upload a valid CSV or Excel spreadsheet.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleManualDataSubmitted = async (title, rawRows) => {
    const cleaned = rawRows
      .map((row) => {
        const obj = {};
        Object.entries(row).forEach(([k, v]) => {
          const key = String(k || '').trim();
          if (!key) return;
          if (typeof v === 'string') {
            const stripped = v.replace(/[$,₹€£%\s,]/g, '');
            const num = Number(stripped);
            obj[key] =
              stripped !== '' &&
              !Number.isNaN(num) &&
              !/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(v.trim())
                ? num
                : v.trim();
          } else {
            obj[key] = v;
          }
        });
        return obj;
      })
      .filter((r) => Object.values(r).some((v) => v !== '' && v !== null && v !== undefined));

    const schema = detectSchema(cleaned);
    if (!cleaned.length || !schema.numericCols.length) {
      setUploadError('Please enter valid rows with at least one numeric column (e.g., Revenue, Expense, Profit).');
      return;
    }

    await persistAndOpen(
      {
        id: `folder-${Date.now()}`,
        name: title,
        badge: 'Real Data',
        currency: '₹',
        defaultDateCol: schema.recommendedDate,
        defaultMetric: schema.recommendedMetric,
        defaultCategoryCol: schema.recommendedCategory || '',
        rows: cleaned,
      },
      'folders'
    );
  };

  const handleDownloadTemplate = () => {
    const csv = generateBlankTemplateCSV();
    downloadBlob(csv, 'trendpulse-blank-template.csv', 'text/csv;charset=utf-8;');
  };

  const handleExportBackup = () => {
    if (!savedFolders.length) return;
    exportFoldersBackupJSON(savedFolders);
  };

  const handleImportBackup = async (file) => {
    setUploadError('');
    try {
      const restored = await parseFoldersBackupFile(file);
      for (const f of restored) {
        await saveFolder(f);
      }
      const all = await loadAllFolders();
      setSavedFolders(all);
    } catch (err) {
      setUploadError(err.message || 'Could not restore backup JSON.');
    }
  };

  const analysis = useMemo(() => {
    if (!dataset?.rows?.length || !metricCol) return null;
    return analyzeDataset({
      rows: dataset.rows,
      dateCol,
      metricCol,
      categoryCol,
      selectedCategory,
      sensitivity,
      currency: currencyOverride,
    });
  }, [dataset, dateCol, metricCol, categoryCol, selectedCategory, sensitivity, currencyOverride]);

  const pnlAnalysis = useMemo(() => {
    if (!dataset?.rows?.length) return null;
    return analyzeMonthlyPnL({
      rows: dataset.rows,
      dateCol,
      categoryCol,
      profitCol,
      revenueCol,
      expenseCol,
      fallbackMetricCol: metricCol,
      currency: currencyOverride,
    });
  }, [dataset, dateCol, categoryCol, profitCol, revenueCol, expenseCol, metricCol, currencyOverride]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--text-muted)] text-sm">
        Loading your workspace...
      </div>
    );
  }

  return (
    <>
      {view === 'landing' || !dataset || !analysis ? (
        <LandingPage
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          savedFolders={savedFolders}
          onOpenFolder={handleOpenFolderById}
          onDeleteFolder={handleDeleteFolder}
          onOpenDataModal={(mode = 'upload') => {
            setUploadError('');
            setUploadModalMode(mode);
            setUploadModalOpen(true);
          }}
          onFileSelected={handleFileSelected}
          onDownloadTemplate={handleDownloadTemplate}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          uploadError={uploadError}
          isParsing={isParsing}
        />
      ) : (
        <StudioDashboard
          dataset={dataset}
          uploadedDatasets={savedFolders}
          onDeleteCustomFolder={handleDeleteFolder}
          currencyOverride={currencyOverride}
          onChangeCurrency={setCurrencyOverride}
          analysis={analysis}
          pnl={pnlAnalysis}
          initialTab={initialTab}
          dateCol={dateCol}
          metricCol={metricCol}
          categoryCol={categoryCol}
          profitCol={profitCol}
          revenueCol={revenueCol}
          expenseCol={expenseCol}
          selectedCategory={selectedCategory}
          sensitivity={sensitivity}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onBackHome={() => setView('landing')}
          onOpenUpload={(mode = 'upload', targetTab = 'folders') => {
            setUploadError('');
            setUploadModalMode(mode);
            setPostUploadTab(targetTab);
            setUploadModalOpen(true);
          }}
          onLoadSample={(id) => handleOpenFolderById(id, initialTab)}
          onDownloadTemplate={handleDownloadTemplate}
          onChangeDateCol={setDateCol}
          onChangeMetricCol={setMetricCol}
          onChangeCategoryCol={(col) => {
            setCategoryCol(col);
            setSelectedCategory('ALL');
          }}
          onChangeProfitCol={setProfitCol}
          onChangeRevenueCol={setRevenueCol}
          onChangeExpenseCol={setExpenseCol}
          onChangeCategory={setSelectedCategory}
          onChangeSensitivity={setSensitivity}
        />
      )}

      <FileDropModal
        open={uploadModalOpen}
        initialMode={uploadModalMode}
        onClose={() => setUploadModalOpen(false)}
        onFileSelected={(file) => handleFileSelected(file, postUploadTab)}
        onManualDataSubmitted={handleManualDataSubmitted}
        onDownloadTemplate={handleDownloadTemplate}
        uploadError={uploadError}
        isParsing={isParsing}
      />
    </>
  );
}
