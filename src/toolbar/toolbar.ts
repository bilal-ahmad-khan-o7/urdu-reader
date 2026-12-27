export {};

document.getElementById('run')!.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'romanize-selection' });
  window.close();
});
const command = (await chrome.commands.getAll()).find((c) => c.name === 'romanize-selection');
document.getElementById('key')!.textContent = command?.shortcut ? ` or press ${command.shortcut}` : '';
