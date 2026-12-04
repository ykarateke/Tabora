import { render } from 'preact';
import { Popup } from './Popup';
import { bootLook } from '../../src/settings';
import './popup.css';

bootLook(); // yeni sekmeyle aynı palet/tema (localStorage aynası aynı eklenti kaynağında paylaşılır)
render(<Popup />, document.getElementById('app')!);
