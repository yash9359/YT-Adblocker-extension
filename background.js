const RULESET_ID = "yt_ad_rules";

function syncRuleset(enabled) {
  chrome.declarativeNetRequest
    .updateEnabledRulesets({
      enableRulesetIds: enabled ? [RULESET_ID] : [],
      disableRulesetIds: enabled ? [] : [RULESET_ID]
    })
    .catch(() => {});
}

function syncFromStorage(initializeDefaults = false) {
  chrome.storage.local.get({ enabled: true, blockedCount: 0 }, (res) => {
    if (initializeDefaults) {
      chrome.storage.local.set({
        enabled: res.enabled,
        blockedCount: res.blockedCount
      });
    }
    syncRuleset(res.enabled);
  });
}

chrome.runtime.onInstalled.addListener(() => syncFromStorage(true));
chrome.runtime.onStartup.addListener(() => syncFromStorage(false));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.enabled) {
    syncRuleset(changes.enabled.newValue);
  }
});
