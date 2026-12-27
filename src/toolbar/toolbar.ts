export {};

document.getElementById('run')!.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'romanize-selection' });
  window.close();
});
const command = (await chrome.commands.getAll()).find((c) => c.name === 'romanize-selection');
// Empty when Chrome could not assign it, for example because another extension already uses it.
document.getElementById('key')!.textContent = command?.shortcut || 'not set';
document.getElementById('change')!.addEventListener('click', async () => {
  await chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  window.close();
});
