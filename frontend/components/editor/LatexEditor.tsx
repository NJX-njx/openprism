'use client';

import { useEffect, useRef, useCallback } from 'react';
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightActiveLine } from '@codemirror/view';
import { EditorState, Extension } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { lintKeymap } from '@codemirror/lint';
import { indentOnInput, bracketMatching, foldGutter, foldKeymap, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { StreamLanguage } from '@codemirror/language';
import { stex } from '@codemirror/legacy-modes/mode/stex';
import { tags } from '@lezer/highlight';

// Dark theme for CodeMirror - matches the app's dark theme
const darkTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '14px',
    backgroundColor: 'hsl(240 10% 3.9%)',
    color: 'hsl(0 0% 98%)',
  },
  '.cm-content': {
    caretColor: 'hsl(0 0% 98%)',
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace',
  },
  '.cm-cursor, .cm-dropCursor': {
    borderLeftColor: 'hsl(0 0% 98%)',
  },
  '.cm-scroller': {
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace',
    lineHeight: '1.6',
  },
  '.cm-gutters': {
    backgroundColor: 'hsl(240 10% 3.9%)',
    color: 'hsl(240 5% 64.9%)',
    borderRight: '1px solid hsl(240 3.7% 15.9%)',
  },
  '.cm-gutterElement': {
    padding: '0 8px 0 4px',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'hsl(240 3.7% 15.9%)',
    color: 'hsl(0 0% 98%)',
  },
  '.cm-activeLine': {
    backgroundColor: 'hsla(240 3.7% 15.9% / 0.5)',
  },
  '.cm-selectionBackground, ::selection': {
    backgroundColor: 'hsl(240 4.9% 25.9%)',
  },
  '&.cm-focused .cm-selectionBackground': {
    backgroundColor: 'hsl(240 4.9% 25.9%)',
  },
  '.cm-searchMatch': {
    backgroundColor: 'hsl(47.9 95.8% 53.1% / 0.3)',
    outline: '1px solid hsl(47.9 95.8% 53.1% / 0.5)',
  },
  '.cm-searchMatch.cm-searchMatch-selected': {
    backgroundColor: 'hsl(47.9 95.8% 53.1% / 0.5)',
  },
  '.cm-foldPlaceholder': {
    backgroundColor: 'hsl(240 3.7% 15.9%)',
    border: 'none',
    color: 'hsl(240 5% 64.9%)',
  },
  '.cm-tooltip': {
    backgroundColor: 'hsl(240 10% 3.9%)',
    border: '1px solid hsl(240 3.7% 15.9%)',
    color: 'hsl(0 0% 98%)',
  },
  '.cm-tooltip-autocomplete': {
    '& > ul > li[aria-selected]': {
      backgroundColor: 'hsl(240 4.9% 25.9%)',
      color: 'hsl(0 0% 98%)',
    },
  },
  '.cm-panels': {
    backgroundColor: 'hsl(240 10% 3.9%)',
    color: 'hsl(0 0% 98%)',
  },
  '.cm-panels.cm-panels-top': {
    borderBottom: '1px solid hsl(240 3.7% 15.9%)',
  },
  '.cm-panels.cm-panels-bottom': {
    borderTop: '1px solid hsl(240 3.7% 15.9%)',
  },
}, { dark: true });

// Syntax highlighting for LaTeX
const darkHighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: 'hsl(217.2 91.2% 59.8%)' },  // blue for commands
  { tag: tags.comment, color: 'hsl(115 54% 45%)', fontStyle: 'italic' },  // green for comments
  { tag: tags.string, color: 'hsl(142.1 70.6% 45.3%)' },  // green for strings
  { tag: tags.variableName, color: 'hsl(280 65% 60%)' },  // purple for variables
  { tag: tags.definition(tags.variableName), color: 'hsl(47.9 95.8% 53.1%)' },  // yellow for definitions
  { tag: tags.bracket, color: 'hsl(0 0% 98%)' },  // white for brackets
  { tag: tags.meta, color: 'hsl(20.5 90.2% 48.2%)' },  // orange for meta
  { tag: tags.operator, color: 'hsl(0 0% 98%)' },  // white for operators
  { tag: tags.number, color: 'hsl(142.1 70.6% 45.3%)' },  // green for numbers
  { tag: tags.heading, color: 'hsl(217.2 91.2% 59.8%)', fontWeight: 'bold' },  // blue for headings
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strong, fontWeight: 'bold' },
]);

interface LatexEditorProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  className?: string;
}

export function LatexEditor({ value, onChange, readOnly = false, className }: LatexEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  const getExtensions = useCallback((): Extension[] => {
    const extensions: Extension[] = [
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      history(),
      foldGutter(),
      indentOnInput(),
      bracketMatching(),
      highlightSelectionMatches(),
      autocompletion(),
      StreamLanguage.define(stex),
      darkTheme,
      syntaxHighlighting(darkHighlightStyle),
      keymap.of([
        ...defaultKeymap,
        ...historyKeymap,
        ...searchKeymap,
        ...completionKeymap,
        ...foldKeymap,
        ...lintKeymap,
      ]),
    ];

    if (!readOnly && onChange) {
      extensions.push(
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChange(update.state.doc.toString());
          }
        })
      );
    }

    if (readOnly) {
      extensions.push(EditorState.readOnly.of(true));
    }

    return extensions;
  }, [onChange, readOnly]);

  useEffect(() => {
    if (!editorRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: getExtensions(),
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  // Update content when value prop changes externally
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const currentValue = view.state.doc.toString();
    if (currentValue !== value) {
      view.dispatch({
        changes: {
          from: 0,
          to: currentValue.length,
          insert: value,
        },
      });
    }
  }, [value]);

  return (
    <div
      ref={editorRef}
      className={`h-full overflow-hidden ${className || ''}`}
    />
  );
}
