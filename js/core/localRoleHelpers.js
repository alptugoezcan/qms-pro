// QMS Pro — Local demo role-management helper functions.

function closeRoleAdminModal() {
  const modal = document.getElementById('role-admin-modal');
  if(modal) modal.classList.remove('open');
}


function addAuditToAllOpenRecords(action, note) {
  dofList = (dofList || []).map(d => {
    if(DOF_FINAL_STATUSES.includes(dofStatus(d))) return d;
    addDofAudit(d, action, note);
    return d;
  });
  saveState();
}
