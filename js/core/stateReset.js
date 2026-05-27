// QMS Pro — Runtime state reset helper.

function resetState(shouldSave = false) {
  dofList = [];
  sikList = [];
  stoklar = defaultStoklar();
  fireler = [];
  kavlar = [];
  auditRecords = [];
  qcRecords = [];
  documentRecords = [];
  improvementRecords = [];
  responsibilityRecords = [];
  supplierRecords = [];
  competencyRecords = [];
  advancedAnalysisRecords = [];
  dofCounter = 1;
  demoMode = false;
  if(shouldSave) saveState();
}
