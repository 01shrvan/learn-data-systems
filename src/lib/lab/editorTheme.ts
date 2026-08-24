import { EditorView } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

/**
 * CodeMirror theme wired to the site's design tokens rather than its own
 * palette, so the editor stays in step with the rest of the page.
 */
const base = EditorView.theme(
  {
    '&': {
      color: 'var(--color-ink-soft)',
      backgroundColor: 'var(--color-plate)',
      fontSize: 'var(--text-step--1)',
      height: '100%',
    },
    '.cm-scroller': {
      fontFamily: 'var(--font-mono)',
      lineHeight: '1.65',
      overflow: 'auto',
    },
    '.cm-content': { caretColor: 'var(--color-live)', padding: '0.75rem 0' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--color-live)', borderLeftWidth: '2px' },
    '&.cm-focused': { outline: 'none' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
      { backgroundColor: 'var(--color-live-wash)' },
    '.cm-gutters': {
      backgroundColor: 'var(--color-plate)',
      color: 'var(--color-ink-dim)',
      border: 'none',
      borderRight: '1px solid var(--color-rule)',
    },
    '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.022)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--color-ink-dim)' },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 0.75rem 0 1rem' },
    '.cm-selectionMatch': { backgroundColor: 'var(--color-live-wash)' },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
      backgroundColor: 'var(--color-live-wash)',
      outline: 'none',
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--color-plate-hi)',
      border: '1px solid var(--color-rule-strong)',
      borderRadius: '0',
      color: 'var(--color-ink-soft)',
    },
    '.cm-tooltip-autocomplete ul li[aria-selected]': {
      backgroundColor: 'var(--color-live-wash)',
      color: 'var(--color-ink)',
    },
    '.cm-panels': { backgroundColor: 'var(--color-plate)', color: 'var(--color-ink-soft)' },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--color-ink-dim)', fontStyle: 'italic' },
  { tag: [t.keyword, t.moduleKeyword, t.controlKeyword], color: '#c58fd0' },
  { tag: [t.definitionKeyword, t.operatorKeyword], color: '#c58fd0' },
  { tag: [t.string, t.special(t.string)], color: '#98c379' },
  { tag: [t.number, t.bool, t.null], color: '#d19a66' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#7cb0e0' },
  { tag: [t.definition(t.variableName), t.definition(t.propertyName)], color: 'var(--color-ink)' },
  { tag: [t.propertyName], color: '#9fc7ea' },
  { tag: [t.className, t.typeName, t.namespace], color: 'var(--color-live)' },
  { tag: [t.operator, t.punctuation, t.separator, t.bracket], color: 'var(--color-ink-dim)' },
  { tag: [t.variableName], color: 'var(--color-ink-soft)' },
  { tag: t.invalid, color: 'var(--color-fail)' },
]);

export const labEditorTheme = [base, syntaxHighlighting(highlight)];
