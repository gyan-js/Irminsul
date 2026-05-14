export function Card({ children, className = '', glow = false }) {
    return (
      <div className={`
        bg-black/60 border border-emerald-900/60 rounded-lg backdrop-blur-sm
        ${glow ? 'shadow-[0_0_20px_rgba(0,255,100,0.08)]' : ''}
        ${className}
      `}>
        {children}
      </div>
    );
  }
  
  export function CardHeader({ children, className = '' }) {
    return (
      <div className={`px-4 py-3 border-b border-emerald-900/40 flex items-center gap-2 ${className}`}>
        {children}
      </div>
    );
  }
  
  export function Btn({ children, onClick, variant = 'primary', disabled = false, className = '', size = 'md' }) {
    const base = 'font-mono rounded transition-all duration-200 flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
    const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' };
    const variants = {
      primary: 'bg-emerald-500/10 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400 hover:shadow-[0_0_10px_rgba(0,255,100,0.2)]',
      danger: 'bg-red-500/10 border border-red-500/50 text-red-300 hover:bg-red-500/20 hover:border-red-400',
      ghost: 'bg-transparent border border-emerald-900/40 text-emerald-600 hover:border-emerald-700 hover:text-emerald-400',
      cyan: 'bg-cyan-500/10 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-400 hover:shadow-[0_0_10px_rgba(0,200,255,0.2)]',
    };
    return (
      <button onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>
        {children}
      </button>
    );
  }
  
  export function Input({ label, className = '', ...props }) {
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        {label && <label className="text-xs text-emerald-600 font-mono uppercase tracking-wider">{label}</label>}
        <input
          {...props}
          className="bg-black/50 border border-emerald-900/60 rounded px-3 py-2 text-sm font-mono text-emerald-200
            placeholder-emerald-900 focus:outline-none focus:border-emerald-500/80 focus:shadow-[0_0_8px_rgba(0,255,100,0.15)]
            transition-all duration-200 w-full"
        />
      </div>
    );
  }
  
  export function Select({ label, className = '', children, ...props }) {
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        {label && <label className="text-xs text-emerald-600 font-mono uppercase tracking-wider">{label}</label>}
        <select
          {...props}
          className="bg-black/80 border border-emerald-900/60 rounded px-3 py-2 text-sm font-mono text-emerald-200
            focus:outline-none focus:border-emerald-500/80 transition-all duration-200 w-full"
        >
          {children}
        </select>
      </div>
    );
  }
  
  export function Badge({ children, color = 'emerald' }) {
    const colors = {
      emerald: 'border-emerald-700 text-emerald-400 bg-emerald-900/20',
      cyan: 'border-cyan-700 text-cyan-400 bg-cyan-900/20',
      yellow: 'border-yellow-700 text-yellow-400 bg-yellow-900/20',
      red: 'border-red-700 text-red-400 bg-red-900/20',
      purple: 'border-purple-700 text-purple-400 bg-purple-900/20',
    };
    return (
      <span className={`text-xs font-mono px-2 py-0.5 rounded border ${colors[color]}`}>
        {children}
      </span>
    );
  }
  
  export function Mono({ children, className = '' }) {
    return <span className={`font-mono text-xs text-emerald-600 ${className}`}>{children}</span>;
  }
  
  export function AddrDisplay({ address, short = true }) {
    if (!address) return <span className="text-emerald-900 text-xs font-mono">—</span>;
    const display = short ? `${address.slice(0, 10)}...${address.slice(-8)}` : address;
    return <span className="font-mono text-xs text-emerald-400 break-all">{display}</span>;
  }
  
  export function Spinner() {
    return (
      <span className="inline-block w-4 h-4 border-2 border-emerald-700 border-t-emerald-400 rounded-full animate-spin" />
    );
  }
  
  export function SectionTitle({ icon, children }) {
    return (
      <div className="flex items-center gap-3 mb-1">
        <span className="text-emerald-400 text-lg">{icon}</span>
        <h2 className="text-emerald-300 font-mono text-sm font-bold uppercase tracking-widest">{children}</h2>
        <div className="flex-1 h-px bg-emerald-900/40" />
      </div>
    );
  }