import { useRef, useState } from "react";
import { Braces } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AUTOMATION_VARIABLES, insertAutomationVariable } from "@/lib/automation-variables";

export function AutomationMessageInput({ value, onChange, stepNumber }: {
  value: string;
  onChange: (value: string) => void;
  stepNumber: number;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const selection = useRef({ start: value.length, end: value.length });
  const [open, setOpen] = useState(false);
  const insert = (token: string) => {
    const result = insertAutomationVariable(value, token, selection.current.start, selection.current.end);
    onChange(result.text);
    setOpen(false);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(result.cursor, result.cursor);
      selection.current = { start: result.cursor, end: result.cursor };
    });
  };
  return (
    <div className="mt-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <label htmlFor={`automation-message-${stepNumber}`} className="text-sm font-medium">Mensagem</label>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" aria-label={`Variáveis da etapa ${stepNumber}`}><Braces /> Variáveis</Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="max-w-[calc(100vw-2rem)] p-2">
            {AUTOMATION_VARIABLES.map((variable) => (
              <Button key={variable.key} type="button" variant="ghost" className="h-auto w-full justify-between gap-2 py-3" onClick={() => insert(variable.token)}>
                <span>{variable.label}</span><code className="text-xs text-muted-foreground">{variable.token}</code>
              </Button>
            ))}
          </PopoverContent>
        </Popover>
      </div>
      <textarea
        id={`automation-message-${stepNumber}`}
        ref={input}
        value={value}
        onChange={(event) => {
          selection.current = { start: event.target.selectionStart, end: event.target.selectionEnd };
          onChange(event.target.value);
        }}
        onSelect={(event) => {
          selection.current = { start: event.currentTarget.selectionStart, end: event.currentTarget.selectionEnd };
        }}
        rows={2}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        placeholder="Mensagem enviada ao cliente"
      />
    </div>
  );
}