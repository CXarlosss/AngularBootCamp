import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef } from 'react';

interface TaskMarkdownEditorProps {
  initialContent: string;
  onUpdate: (content: string) => void;
}

export function TaskMarkdownEditor({ initialContent, onUpdate }: TaskMarkdownEditorProps) {
  const debounceTimerRef = useRef<NodeJS.Timeout>();

  const editor = useEditor({
    extensions: [StarterKit],
    content: initialContent,
    editorProps: {
      attributes: {
        // TipTap Headless: Inyectamos clases nativas de Tailwind Typography (prose)
        // Eliminamos outlines para mantener el aspecto "físico"
        class: 'prose prose-sm prose-invert focus:outline-none max-w-none prose-p:leading-relaxed prose-pre:bg-secondary prose-pre:border prose-pre:border-border/50 h-full w-full min-h-[200px]',
      },
    },
    onUpdate: ({ editor }) => {
      // Cortafuegos de Renderizado: Debounced Auto-Save
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        onUpdate(editor.getHTML());
      }, 500); // 500ms de inactividad dactilar
    },
  });

  // Re-hidratación en frío (Cold Swap) al cambiar de tarea con J/K
  useEffect(() => {
    if (editor && initialContent !== editor.getHTML()) {
      editor.commands.setContent(initialContent);
    }
  }, [editor, initialContent]);

  // Limpieza del timer al desmontar
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  return (
    <div className="w-full h-full overflow-y-auto scrollbar-thin mt-2">
      <EditorContent editor={editor} className="h-full" />
    </div>
  );
}
