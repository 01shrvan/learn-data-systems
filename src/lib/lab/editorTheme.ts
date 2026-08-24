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
      color: 'var(--fg-1)',
      backgroundColor: 'var(--ink-1)',
      fontSize: 'var(--step--1)',
      height: '100%',
    },
    '.cm-scroller': {
      fontFamily: 'var(--font-mono)',
      lineHeight: '1.65',
      overflow: 'auto',
    },
    '.cm-content': { caretColor: 'var(--accent)', padding: 'var(--s-3) 0' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--accent)', borderLeftWidth: '2px' },
    '&.cm-focused': { outline: 'none' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
      { backgroundColor: 'var(--accent-soft)' },
    '.cm-gutters': {
      backgroundColor: 'var(--ink-1)',
      color: 'var(--fg-3)',
      border: 'none',
      borderRight: '1px solid var(--hairline)',
    },
    '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.022)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--fg-2)' },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 var(--s-3) 0 var(--s-4)' },
    '.cm-selectionMatch': { backgroundColor: 'rgba(224,160,42,0.12)' },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
      backgroundColor: 'var(--accent-soft)',
      outline: 'none',
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--ink-3)',
      border: '1px solid var(--hairline-strong)',
      borderRadius: 'var(--radius)',
      color: 'var(--fg-1)',
    },
    '.cm-tooltip-autocomplete ul li[aria-selected]': {
      backgroundColor: 'var(--accent-soft)',
      color: 'var(--fg-0)',
    },
    '.cm-panels': { backgroundColor: 'var(--ink-2)', color: 'var(--fg-1)' },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--fg-3)', fontStyle: 'italic' },
  { tag: [t.keyword, t.moduleKeyword, t.controlKeyword], color: '#c58fd0' },
  { tag: [t.definitionKeyword, t.operatorKeyword], color: '#c58fd0' },
  { tag: [t.string, t.special(t.string)], color: '#98c379' },
  { tag: [t.number, t.bool, t.null], color: '#d19a66' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#7cb0e0' },
  { tag: [t.definition(t.variableName), t.definition(t.propertyName)], color: 'var(--fg-0)' },
  { tag: [t.propertyName], color: '#9fc7ea' },
  { tag: [t.className, t.typeName, t.namespace], color: 'var(--accent)' },
  { tag: [t.operator, t.punctuation, t.separator, t.bracket], color: 'var(--fg-2)' },
  { tag: [t.variableName], color: 'var(--fg-1)' },
  { tag: t.invalid, color: 'var(--fail)' },
]);

export const labEditorTheme = [base, syntaxHighlighting(highlight)];
