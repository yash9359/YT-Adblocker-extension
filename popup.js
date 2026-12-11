const toggleSwitch = document.getElementById("toggleSwitch");
const statusBadge = document.getElementById("statusBadge");
const blockedCountEl = document.getElementById("blockedCount");
const resetBtn = document.getElementById("resetBtn");

function updateUI(enabled, count) {
  toggleSwitch.checked = enabled;
  statusBadge.textContent = enabled ? "Active" : "Paused";
  statusBadge.className = `badge ${enabled ? "on" : "off"}`;
  blockedCountEl.textContent = count;
}

chrome.storage.local.get({ enabled: true, blockedCount: 0 }, (res) => {
  updateUI(res.enabled, res.blockedCount);
});

toggleSwitch.addEventListener("change", () => {
  const enabled = toggleSwitch.checked;
  chrome.storage.local.set({ enabled });
});

resetBtn.addEventListener("click", () => {
  chrome.storage.local.set({ blockedCount: 0 });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  chrome.storage.local.get({ enabled: true, blockedCount: 0 }, (res) => {
    updateUI(res.enabled, res.blockedCount);
  });
});
