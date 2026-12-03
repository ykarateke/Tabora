import { render } from 'preact';
import { App } from './App';
import { applyTheme, currentHour } from '../../src/time';
import './style.css';

applyTheme(currentHour());

render(<App />, document.getElementById('app')!);
