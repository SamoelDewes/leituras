export function LumiAmbientGlow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--bg-app)]"
    >
      {/* Difusão atmosférica quente */}
      <div className="lumi-ambient-bloom absolute inset-0" />

      {/* Halo luminoso amarelo-dourado central */}
      <div className="lumi-ambient-orb animate-lumi-aura absolute left-1/2 top-[46%] w-[440px] h-[440px] max-w-[115vw] max-h-[115vw] rounded-full blur-[46px]" />
    </div>
  );
}
