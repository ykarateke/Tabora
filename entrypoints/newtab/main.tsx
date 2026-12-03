import { render } from 'preact';
import { App } from './App';
import { bootLook } from '../../src/settings';
import './style.css';

bootLook();
render(<App />, document.getElementById('app')!);
