const DEFAULT_BASE_URL = "http://127.0.0.1:8080";

const refs = {
  apiBaseUrl: document.getElementById("apiBaseUrl"),
  saveBtn: document.getElementById("saveBtn"),
  savedMessage: document.getElementById("savedMessage"),
};

async function loadOptions() {
  const stored = await chrome.storage.sync.get(["apiBaseUrl"]);
  refs.apiBaseUrl.value = stored.apiBaseUrl || DEFAULT_BASE_URL;
}

function normalizeUrl(input) {
  const value = String(input || "").trim();
  if (!value) return DEFAULT_BASE_URL;
  return value.replace(/\/+$/, "");
}

async function saveOptions() {
  const value = normalizeUrl(refs.apiBaseUrl.value);
  await chrome.storage.sync.set({ apiBaseUrl: value });
  refs.savedMessage.textContent = "Saved";
  window.setTimeout(() => {
    refs.savedMessage.textContent = "";
  }, 1500);
}

refs.saveBtn.addEventListener("click", () => {
  void saveOptions();
});

void loadOptions();
