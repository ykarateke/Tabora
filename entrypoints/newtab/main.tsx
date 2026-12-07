import { render } from 'preact';
import { App } from './App';
import { bootLook, loadMirror } from '../../src/settings';
import { setOnlineIcons } from '../../src/favcache';
import { loadSky } from './sky-load';
import './style.css';

bootLook();
// Three.js parçasını storage/render ile paralel indirmeye başla (animasyon kapalı ya da görsel arka planda gerek yok).
const boot = loadMirror();
setOnlineIcons(boot.onlineIcons);
if (boot.bg === 'palette' && boot.animated) void loadSky().catch(() => {});
render(<App />, document.getElementById('app')!);
