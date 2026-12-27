export {};

const at = (id: string) => document.getElementById(id)!;
const commands = await chrome.commands.getAll();
for (const [button, key, type] of [['area', 'area-key', 'select-area'], ['run', 'key', 'romanize-selection']] as const) {
  at(button).addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type });
    window.close();
  });
  // Empty when Chrome could not assign it, for example because another extension already uses it.
  at(key).textContent = commands.find((c) => c.name === type)?.shortcut || 'no shortcut';
}
at('change').addEventListener('click', async () => {
  await chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  window.close();
});
