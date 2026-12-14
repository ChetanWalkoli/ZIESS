import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Check, RotateCcw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { QUICK_AGENT_CHIPS } from '../../utils/constants';
import { agentService } from '../../services/agent.service';
import { useEditorStore } from '../../store/editorStore';
import { useCreditStore } from '../../store/creditStore';

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl rounded-bl-md bg-white border border-[#EDE6DA] shadow-sm"
    >
      <div className="flex items-center gap-1">
        <span className="w-2 h-2 rounded-full bg-[#FF5C28] animate-dot-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 rounded-full bg-[#FFC53D] animate-dot-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 rounded-full bg-[#1DB87A] animate-dot-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <span className="text-xs text-[#5A5650] font-medium">Editing your photo...</span>
    </motion.div>
  );
}

export default function AgentChat() {
  const [prompt, setPrompt] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');
  const endRef = useRef(null);

  const {
    currentImage,
    processing,
    setProcessing,
    setProcessedResult,
    agentMessages,
    pushAgentMessage,
  } = useEditorStore();
  const setCredits = useCreditStore((s) => s.setCredits);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [agentMessages, processing]);

  const runPrompt = async (text, chipId = null) => {
    if (!currentImage?._id) {
      toast.error('Upload a photo first to start editing');
      return;
    }
    const cleanPrompt = text.trim();
    if (!cleanPrompt) return;

    setLastPrompt(cleanPrompt);
    pushAgentMessage({ role: 'user', text: cleanPrompt });
    setPrompt('');
    setProcessing(true, 'Planning & running studio edits...');

    try {
      const res = chipId
        ? await agentService.quickPrompt({ imageId: currentImage._id, chip: chipId })
        : await agentService.chat({ imageId: currentImage._id, prompt: cleanPrompt });

      setProcessedResult({ image: res.image, sheetUrl: res.sheetUrl || '' });
      if (typeof res.credits === 'number') setCredits(res.credits);

      pushAgentMessage({
        role: 'assistant',
        text: res.summary,
        planner: res.planner,
        steps: res.steps || [],
        critic: res.critic || null,
      });
      toast.success(`Done in ${res.steps?.length || 0} steps (2 credits)`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Could not complete edit';
      toast.error(msg);
      pushAgentMessage({
        role: 'assistant',
        text: msg,
        isError: true,
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runPrompt(prompt);
  };

  return (
    <div className="flex flex-col h-full bg-[#FFFBF5]">
      {/* Chat Header */}
      <div className="px-4 py-3 bg-white border-b border-[#EDE6DA] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="relative w-2.5 h-2.5 rounded-full bg-[#1DB87A]">
            <span className="absolute inset-0 rounded-full bg-[#1DB87A] animate-ping opacity-40" />
          </span>
          <div>
            <div className="text-xs font-semibold text-[#191817]">Studio Assistant</div>
            <div className="text-[11px] text-[#9A948C]">English &amp; Hinglish</div>
          </div>
        </div>
        <Badge tone="accent">2 credits</Badge>
      </div>

      {/* Quick Tap Chips */}
      <div className="px-4 py-3 bg-white border-b border-[#EDE6DA]">
        <div className="text-[11px] font-medium text-[#9A948C] mb-2">Quick prompts</div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_AGENT_CHIPS.map((chip) => (
            <button
              key={chip.id}
              disabled={processing || !currentImage}
              onClick={() => runPrompt(chip.prompt, chip.id)}
              className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#FFFBF5] text-[#191817] border border-[#EDE6DA] hover:bg-[#1A1A18] hover:text-white hover:border-[#1A1A18] transition-colors disabled:opacity-40"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Messages Feed — WhatsApp / iMessage Style */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        <AnimatePresence initial={false}>
          {agentMessages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[92%] text-[13px] leading-relaxed ${
                  msg.role === 'user'
                    ? 'px-4 py-2.5 rounded-2xl rounded-br-md bg-[#FF5C28] text-white shadow-[0_4px_12px_rgba(255,92,40,0.22)]'
                    : 'px-4 py-3 rounded-2xl rounded-bl-md bg-white border border-[#EDE6DA] text-[#191817] shadow-xs'
                }`}
              >
                <p className={msg.isError ? 'text-[#DC2626]' : ''}>{msg.text}</p>

                {/* Animated Step Timeline */}
                {msg.steps?.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#EDE6DA] space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#9A948C]">
                      <span>Done in {msg.steps.length} steps</span>
                      {msg.planner && <span>{msg.planner}</span>}
                    </div>
                    <div className="space-y-1.5">
                      {msg.steps.map((step, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.08, duration: 0.2 }}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-4 h-4 rounded-full bg-[#E9F9F1] text-[#1DB87A] flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5" strokeWidth={2.75} />
                            </span>
                            <span className="text-[#191817] truncate">{step.label || step.tool}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#9A948C] shrink-0">
                            {step.durationMs ? `${step.durationMs}ms` : 'done'}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Critic Quality Pass */}
                {msg.critic && (
                  <div className="mt-3 pt-2.5 border-t border-[#EDE6DA] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#191817]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#1DB87A]" strokeWidth={2} />
                        Quality Check
                      </span>
                      <Badge tone={msg.critic.passed ? 'success' : 'warning'}>
                        {msg.critic.passed ? 'Pass' : 'Review'} · {Math.round((msg.critic.score || 1) * 100)}%
                      </Badge>
                    </div>
                    {msg.critic.checks?.map((c, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[11px] text-[#5A5650]">
                        <span>{c.name}</span>
                        <span className="font-mono text-[10px] text-[#9A948C]">{c.detail}</span>
                      </div>
                    ))}
                    {lastPrompt && (
                      <div className="pt-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 px-3 text-[11px]"
                          disabled={processing}
                          onClick={() => runPrompt(lastPrompt)}
                        >
                          <RotateCcw className="w-3 h-3" strokeWidth={1.8} />
                          Try again
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {processing && <TypingIndicator />}
        <div ref={endRef} />
      </div>

      {/* Chat Composer */}
      <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-[#EDE6DA]">
        <div className="flex items-center gap-2">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={processing || !currentImage}
            placeholder={
              currentImage
                ? 'Type in Hinglish... e.g. "Passport photo bana do"'
                : 'Upload a photo first...'
            }
            className="flex-1 h-10 px-4 rounded-full bg-[#FFFBF5] border border-[#EDE6DA] text-xs text-[#191817] placeholder:text-[#9A948C] focus:outline-none focus:border-[#FF5C28] focus:ring-4 focus:ring-[#FF5C28]/15 transition-all"
          />
          <Button
            type="submit"
            variant="primary"
            size="icon"
            className="h-10 w-10 shrink-0"
            disabled={processing || !currentImage || !prompt.trim()}
            aria-label="Send prompt"
          >
            <Send className="w-4 h-4" strokeWidth={2} />
          </Button>
        </div>
      </form>
    </div>
  );
}
