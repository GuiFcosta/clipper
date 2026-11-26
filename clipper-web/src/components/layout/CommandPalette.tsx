import { ArrowRight, Calendar, Compass, LayoutDashboard, MapPin, Search, Store, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { extractNeighborhood, fetchBarberShops } from '../../lib/landingApi';

interface CommandItem {
  id: string;
  group: 'Barbearias' | 'Navegação';
  title: string;
  subtitle: string;
  to: string;
  icon: 'shop' | 'radar' | 'appointments' | 'b2b' | 'partner';
}

const DEFAULT_SHOP_ITEMS: CommandItem[] = [
  {
    id: 'shop-mayfair',
    group: 'Barbearias',
    title: 'The Mayfair Atelier',
    subtitle: 'Jardins • Clássica & Speakeasy • ★ 4.9',
    to: '/barbearia/grid-lab-01',
    icon: 'shop',
  },
  {
    id: 'shop-mare',
    group: 'Barbearias',
    title: 'Maré & Vinil Studio',
    subtitle: 'Vila Madalena • Street & Vinil • ★ 4.8',
    to: '/barbearia/kinetic-cuts',
    icon: 'shop',
  },
  {
    id: 'shop-mono',
    group: 'Barbearias',
    title: 'Mono Barber Lab',
    subtitle: 'Pinheiros • Minimalista & Tech • ★ 5.0',
    to: '/barbearia/mono-grooming',
    icon: 'shop',
  },
  {
    id: 'shop-vertice',
    group: 'Barbearias',
    title: 'Vértice Studio Tech',
    subtitle: 'Itaim Bibi • Contemporânea • ★ 4.98',
    to: '/barbearia/vertice-studio',
    icon: 'shop',
  },
];

const NAV_ITEMS: CommandItem[] = [
  {
    id: 'nav-radar',
    group: 'Navegação',
    title: 'Radar Ao Vivo',
    subtitle: 'Explorar barbearias próximas no mapa',
    to: '/radar',
    icon: 'radar',
  },
  {
    id: 'nav-appointments',
    group: 'Navegação',
    title: 'Meus Agendamentos',
    subtitle: 'Passe Digital, QR Code e histórico',
    to: '/meus-agendamentos',
    icon: 'appointments',
  },
  {
    id: 'nav-partner',
    group: 'Navegação',
    title: 'Para Barbearias & Integração',
    subtitle: 'Inscrever estúdio ou integrar agenda existente',
    to: '/para-barbearias',
    icon: 'partner',
  },
  {
    id: 'nav-b2b',
    group: 'Navegação',
    title: 'Painel B2B (Estúdio)',
    subtitle: 'Agenda ao vivo, equipe e bloqueios',
    to: '/b2b',
    icon: 'b2b',
  },
];

function ItemIcon({ icon }: { icon: CommandItem['icon'] }) {
  if (icon === 'shop') return <MapPin className="w-4 h-4 text-accent" />;
  if (icon === 'radar') return <Compass className="w-4 h-4 text-primary" />;
  if (icon === 'appointments') return <Calendar className="w-4 h-4 text-primary" />;
  if (icon === 'partner') return <Store className="w-4 h-4 text-primary" />;
  return <LayoutDashboard className="w-4 h-4 text-primary" />;
}

export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent('clipper:open-command'));
}

export function CommandPalette() {
  const navigate = useNavigate();
  const { isB2BUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [shopItems, setShopItems] = useState<CommandItem[]>(DEFAULT_SHOP_ITEMS);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    fetchBarberShops({ page: 1, pageSize: 12 })
      .then((res) => {
        if (cancelled || res.items.length === 0) return;
        const mapped: CommandItem[] = res.items.map((shop) => {
          const neighborhood = shop.neighborhood || extractNeighborhood(shop.address);
          const styleTag = shop.styleTag || 'Atendimento com hora marcada';
          const rating = shop.averageRating > 0 ? `★ ${shop.averageRating.toFixed(1)}` : 'Novo';
          return {
            id: `shop-api-${shop.id}`,
            group: 'Barbearias',
            title: shop.name,
            subtitle: `${neighborhood} • ${styleTag} • ${rating}`,
            to: `/barbearia/${shop.id}`,
            icon: 'shop',
          };
        });
        setShopItems(mapped);
      })
      .catch(() => {
        // Keep DEFAULT_SHOP_ITEMS fallback when offline
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const allItems = useMemo(
    () => [
      ...shopItems,
      ...NAV_ITEMS.filter((item) => item.id !== 'nav-b2b' || isB2BUser),
    ],
    [shopItems, isB2BUser],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [allItems, query]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
        setQuery('');
        setActiveIndex(0);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    function handleCustomOpen() {
      setOpen(true);
      setQuery('');
      setActiveIndex(0);
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('clipper:open-command', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('clipper:open-command', handleCustomOpen);
    };
  }, []);

  function selectItem(item: CommandItem) {
    setOpen(false);
    navigate(item.to);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0,
      );
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      selectItem(filtered[activeIndex]);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-surface-paper border border-outline rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-outline">
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Buscar barbearias, bairros ou páginas..."
                className="w-full bg-transparent text-sm text-on-surface placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-xs text-on-surface-variant">
                  Nenhum resultado para &quot;{query}&quot;
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectItem(item)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-surface-container-low' : 'hover:bg-surface-container-low/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-surface-paper border border-outline flex items-center justify-center shrink-0">
                          <ItemIcon icon={item.icon} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-primary truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-on-surface-variant truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 transition-opacity ${
                          isActive ? 'text-accent opacity-100' : 'opacity-0'
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Hint */}
            <div className="px-4 py-2.5 bg-surface-container-low border-t border-outline flex items-center justify-between text-[11px] text-on-surface-variant">
              <span>Use ↑↓ para navegar e Enter para abrir</span>
              <span className="font-mono">ESC para fechar</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
