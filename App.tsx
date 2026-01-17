
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Manga, Volume, User, MangaStatus } from './types';
import { Icons, GENRES, STATUS_COLORS } from './constants';
import { generateSynopsis } from './services/geminiService';

// --- Local Storage Helpers ---
const STORAGE_KEY = 'mangalist_data_v1';
const AUTH_KEY = 'mangalist_user_v1';

const loadData = () => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : { mangas: [], volumes: [] };
};

const saveData = (mangas: Manga[], volumes: Volume[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ mangas, volumes }));
};

// --- Mock Initial Data ---
const INITIAL_MANGAS: Manga[] = [
  {
    id: '1',
    userId: 'mock-user',
    title: 'One Piece',
    author: 'Eiichiro Oda',
    publisher: 'Panini',
    releaseYear: 1997,
    genres: ['Ação', 'Aventura', 'Shounen'],
    synopsis: 'Monkey D. Luffy se recusa a deixar qualquer um ficar no caminho de sua busca para se tornar o Rei dos Piratas.',
    status: MangaStatus.ONGOING,
    mainCoverUrl: 'https://images.unsplash.com/photo-1580477667995-2b94f01c9516?q=80&w=400&h=600&auto=format&fit=crop',
    favorite: true,
    createdAt: Date.now(),
  },
  {
    id: '2',
    userId: 'mock-user',
    title: 'Berserk',
    author: 'Kentaro Miura',
    publisher: 'Panini',
    releaseYear: 1989,
    genres: ['Ação', 'Sombrio', 'Seinen'],
    synopsis: 'Guts é um mercenário solitário que se vê ligado ao destino de Griffith, o carismático líder da Bando do Falcão.',
    status: MangaStatus.INCOMPLETE,
    mainCoverUrl: 'https://images.unsplash.com/photo-1618336753974-aae8e04506aa?q=80&w=400&h=600&auto=format&fit=crop',
    favorite: false,
    createdAt: Date.now() - 100000,
  }
];

// --- Sub-components ---

const Badge: React.FC<{ status: MangaStatus }> = ({ status }) => (
  <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold text-white ${STATUS_COLORS[status]}`}>
    {status}
  </span>
);

const MangaCard: React.FC<{ manga: Manga; onClick: () => void; onToggleFav: (id: string) => void }> = ({ manga, onClick, onToggleFav }) => (
  <div className="group relative bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 border border-zinc-200 hover:border-red-500/50 cursor-pointer flex flex-col h-full">
    <div className="relative aspect-[2/3] overflow-hidden" onClick={onClick}>
      <img src={manga.mainCoverUrl} alt={manga.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
      <div className="absolute top-2 right-2">
         <button 
           onClick={(e) => { e.stopPropagation(); onToggleFav(manga.id); }} 
           className="p-2 bg-white/40 backdrop-blur-md rounded-full hover:bg-white/60 transition-colors"
         >
           <Icons.Heart active={manga.favorite} />
         </button>
      </div>
      <div className="absolute bottom-3 left-3 flex flex-col gap-1">
        <Badge status={manga.status} />
      </div>
    </div>
    <div className="p-4 flex flex-col flex-grow bg-white" onClick={onClick}>
      <h3 className="text-lg font-bold line-clamp-1 group-hover:text-red-600 transition-colors uppercase font-manga tracking-wider text-zinc-900">{manga.title}</h3>
      <p className="text-zinc-500 text-sm italic">{manga.author}</p>
      <div className="mt-2 flex flex-wrap gap-1">
        {manga.genres.slice(0, 2).map(g => (
          <span key={g} className="text-[10px] bg-zinc-100 text-zinc-600 px-1.5 py-0.5 rounded border border-zinc-200">{g}</span>
        ))}
      </div>
    </div>
  </div>
);

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
    <div className="bg-white border border-zinc-200 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between p-6 border-b border-zinc-100">
        <h2 className="text-xl font-manga uppercase text-red-600 tracking-widest">{title}</h2>
        <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-zinc-600">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
      <div className="p-6 max-h-[80vh] overflow-y-auto">
        {children}
      </div>
    </div>
  </div>
);

const ConfirmDialog: React.FC<{ title: string; message: string; onConfirm: () => void; onCancel: () => void; confirmText?: string; cancelText?: string }> = ({ title, message, onConfirm, onCancel, confirmText = "Sim, Excluir", cancelText = "Não" }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in zoom-in-95 duration-200">
    <div className="bg-white border border-red-100 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl p-8 text-center space-y-6">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-50 text-red-500 mb-2">
         <Icons.Delete />
      </div>
      <h2 className="text-2xl font-manga uppercase text-zinc-900 tracking-widest">{title}</h2>
      <p className="text-zinc-600 font-medium">{message}</p>
      <div className="flex gap-4">
        <button 
          onClick={onCancel} 
          className="flex-1 py-4 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold transition-all active:scale-95"
        >
          {cancelText}
        </button>
        <button 
          onClick={onConfirm} 
          className="flex-1 py-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold transition-all active:scale-95 shadow-lg shadow-red-600/20"
        >
          {confirmText}
        </button>
      </div>
    </div>
  </div>
);

// --- Main App Component ---

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(AUTH_KEY);
    return saved ? JSON.parse(saved) : null;
  });

  const [mangas, setMangas] = useState<Manga[]>([]);
  const [volumes, setVolumes] = useState<Volume[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [view, setView] = useState<'grid' | 'details' | 'dashboard'>('grid');
  const [selectedMangaId, setSelectedMangaId] = useState<string | null>(null);
  
  // Modals
  const [showMangaModal, setShowMangaModal] = useState(false);
  const [showVolumeModal, setShowVolumeModal] = useState(false);
  const [editingManga, setEditingManga] = useState<Manga | null>(null);
  const [editingVolume, setEditingVolume] = useState<Volume | null>(null);
  const [mangaToDeleteId, setMangaToDeleteId] = useState<string | null>(null);
  const [volumeToDeleteId, setVolumeToDeleteId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterGenre, setFilterGenre] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const [isGeneratingSynopsis, setIsGeneratingSynopsis] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initial Load
  useEffect(() => {
    const data = loadData();
    if (data.mangas.length === 0 && !localStorage.getItem('mangalist_initialized')) {
      setMangas(INITIAL_MANGAS);
      localStorage.setItem('mangalist_initialized', 'true');
    } else {
      setMangas(data.mangas || []);
      setVolumes(data.volumes || []);
    }
    setIsLoaded(true);
  }, []);

  // Sync with Local Storage
  useEffect(() => {
    if (isLoaded) {
      saveData(mangas, volumes);
    }
  }, [mangas, volumes, isLoaded]);

  const filteredMangas = useMemo(() => {
    return mangas
      .filter(m => 
        (m.title.toLowerCase().includes(search.toLowerCase()) || m.author.toLowerCase().includes(search.toLowerCase())) &&
        (filterGenre === 'All' || m.genres.includes(filterGenre)) &&
        (filterStatus === 'All' || m.status === filterStatus)
      )
      .sort((a, b) => {
        if (sortBy === 'alphabetical') return a.title.localeCompare(b.title);
        if (sortBy === 'newest') return b.createdAt - a.createdAt;
        if (sortBy === 'oldest') return a.createdAt - b.createdAt;
        return 0;
      });
  }, [mangas, search, filterGenre, filterStatus, sortBy]);

  const stats = useMemo(() => ({
    total: mangas.length,
    vols: volumes.length,
    completed: mangas.filter(m => m.status === MangaStatus.COMPLETED).length,
    ongoing: mangas.filter(m => m.status === MangaStatus.ONGOING).length,
    incomplete: mangas.filter(m => m.status === MangaStatus.INCOMPLETE).length,
  }), [mangas, volumes]);

  const handleLogin = () => {
    const mockUser = { id: 'mock-user', email: 'user@example.com', name: 'Otaku Master', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix' };
    setUser(mockUser);
    localStorage.setItem(AUTH_KEY, JSON.stringify(mockUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem(AUTH_KEY);
  };

  const handleAddManga = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newManga: Manga = {
      id: editingManga ? editingManga.id : Math.random().toString(36).substr(2, 9),
      userId: user?.id || 'guest',
      title: formData.get('title') as string,
      author: formData.get('author') as string,
      publisher: formData.get('publisher') as string,
      releaseYear: parseInt(formData.get('year') as string),
      genres: (formData.get('genres') as string).split(',').map(g => g.trim()),
      synopsis: formData.get('synopsis') as string,
      status: formData.get('status') as MangaStatus,
      mainCoverUrl: (formData.get('coverUrl') as string) || `https://picsum.photos/seed/${formData.get('title')}/400/600`,
      favorite: editingManga ? editingManga.favorite : false,
      createdAt: editingManga ? editingManga.createdAt : Date.now(),
      pdfLink: formData.get('pdfLink') as string,
    };

    if (editingManga) {
      setMangas(mangas.map(m => m.id === editingManga.id ? newManga : m));
    } else {
      setMangas([newManga, ...mangas]);
    }
    setShowMangaModal(false);
    setEditingManga(null);
  };

  const confirmDeleteManga = () => {
    if (!mangaToDeleteId) return;
    setMangas(mangas.filter(m => m.id !== mangaToDeleteId));
    setVolumes(volumes.filter(v => v.mangaId !== mangaToDeleteId));
    if (selectedMangaId === mangaToDeleteId) setView('grid');
    setMangaToDeleteId(null);
  };

  const confirmDeleteVolume = () => {
    if (!volumeToDeleteId) return;
    setVolumes(volumes.filter(v => v.id !== volumeToDeleteId));
    setVolumeToDeleteId(null);
    setShowVolumeModal(false);
    setEditingVolume(null);
  };

  const handleToggleFav = (id: string) => {
    setMangas(mangas.map(m => m.id === id ? { ...m, favorite: !m.favorite } : m));
  };

  const handleSaveVolume = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedMangaId) return;
    const formData = new FormData(e.currentTarget);
    const newVol: Volume = {
      id: editingVolume ? editingVolume.id : Math.random().toString(36).substr(2, 9),
      mangaId: selectedMangaId,
      number: parseInt(formData.get('number') as string),
      title: formData.get('title') as string,
      releaseYear: parseInt(formData.get('year') as string),
      pages: parseInt(formData.get('pages') as string),
      coverUrl: (formData.get('coverUrl') as string) || `https://picsum.photos/seed/${selectedMangaId}-${formData.get('number')}/400/600`,
      pdfUrl: formData.get('pdfUrl') as string,
      read: editingVolume ? editingVolume.read : false,
    };

    if (editingVolume) {
      setVolumes(volumes.map(v => v.id === editingVolume.id ? newVol : v));
    } else {
      setVolumes([...volumes, newVol]);
    }
    
    setShowVolumeModal(false);
    setEditingVolume(null);
  };

  const handleAutoSynopsis = async (title: string) => {
    if (!title) return;
    setIsGeneratingSynopsis(true);
    const syn = await generateSynopsis(title);
    const synopsisTextarea = document.getElementById('synopsis-textarea') as HTMLTextAreaElement;
    if (synopsisTextarea) synopsisTextarea.value = syn;
    setIsGeneratingSynopsis(false);
  };

  const exportData = () => {
    const dataStr = JSON.stringify({ mangas, volumes }, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = 'mangalist_backup.json';
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsedData = JSON.parse(event.target?.result as string);
          if (parsedData.mangas && Array.isArray(parsedData.mangas)) {
            setMangas(parsedData.mangas);
            setVolumes(parsedData.volumes || []);
            alert('Dados importados com sucesso!');
          }
        } catch (error) {
          alert('Erro ao importar arquivo. Verifique se o formato está correto.');
        }
      };
    }
  };

  if (!user) {
    // Array of thematic seeds for the mural
    const animeSeeds = [
      'naruto', 'onepiece', 'dragonball', 'bleach', 'jojo', 'hxh', 
      'deathnote', 'berserk', 'akira', 'evangelion', 'cowboybebop',
      'fma', 'totoro', 'ghibli', 'spirited', 'manga', 'animeart',
      'japan', 'tokyo', 'cyberpunk', 'samurai', 'ninja', 'shounen',
      'seinen', 'kimetsu', 'jujutsu', 'chainsawman', 'titan'
    ];

    return (
      <div className="flex min-h-screen items-center justify-center p-6 bg-zinc-50 relative overflow-hidden">
        {/* Anime Mural Background */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 w-[160%] -translate-x-10 -translate-y-10 rotate-6 opacity-20">
            {Array.from({ length: 48 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-zinc-200 rounded-xl overflow-hidden shadow-sm">
                <img 
                  src={`https://picsum.photos/seed/${animeSeeds[i % animeSeeds.length]}-${i}/300/450`} 
                  className="w-full h-full object-cover transition-transform duration-1000"
                  alt=""
                />
              </div>
            ))}
          </div>
          {/* Soft White Gradient Overlay for Light Theme */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/90 via-white/40 to-white/90 backdrop-blur-[2px]" />
        </div>

        <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-2xl p-8 rounded-[2rem] border border-zinc-200 shadow-[0_20px_50px_rgba(0,0,0,0.1)]">
          <div className="text-center mb-8">
            <h1 className="text-6xl font-manga text-red-600 mb-2 italic drop-shadow-sm">MangáList</h1>
            <p className="text-zinc-500 font-semibold tracking-wide uppercase text-xs">A Sua Biblioteca Digital Definitiva</p>
          </div>
          <div className="space-y-4">
            <button onClick={handleLogin} className="w-full flex items-center justify-center gap-3 bg-zinc-900 text-white py-4 rounded-2xl font-bold hover:bg-zinc-800 transition-all active:scale-95 shadow-xl">
              <Icons.Google /> Entrar com Google
            </button>
            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-200"></div></div>
              <div className="relative flex justify-center text-xs uppercase font-bold"><span className="bg-white px-3 text-zinc-400">ou use sua conta</span></div>
            </div>
            <div className="space-y-3">
              <input type="email" placeholder="Email de Otaku" className="w-full bg-zinc-50 border-zinc-200 border-2 p-4 rounded-2xl focus:border-red-500 outline-none transition-all text-zinc-900 placeholder:text-zinc-400" />
              <input type="password" placeholder="Senha Secreta" className="w-full bg-zinc-50 border-zinc-200 border-2 p-4 rounded-2xl focus:border-red-500 outline-none transition-all text-zinc-900 placeholder:text-zinc-400" />
            </div>
            <button onClick={handleLogin} className="w-full bg-red-600 hover:bg-red-500 text-white py-4 rounded-2xl font-black text-lg uppercase tracking-widest transition-all shadow-lg shadow-red-600/30 active:scale-95">
              Entrar Agora
            </button>
          </div>
          <p className="mt-8 text-center text-zinc-500 text-sm font-medium">
            Novo por aqui? <span className="text-red-600 cursor-pointer hover:underline font-bold">Crie seu perfil!</span>
          </p>
        </div>
      </div>
    );
  }

  const selectedManga = mangas.find(m => m.id === selectedMangaId);
  const selectedMangaVolumes = volumes.filter(v => v.mangaId === selectedMangaId).sort((a,b) => a.number - b.number);

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-zinc-200 px-4 md:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <h1 className="text-3xl font-manga text-red-600 cursor-pointer tracking-widest" onClick={() => setView('grid')}>MangáList</h1>
          <nav className="hidden md:flex items-center gap-6">
            <button onClick={() => setView('grid')} className={`font-medium transition-colors ${view === 'grid' ? 'text-red-600' : 'text-zinc-500 hover:text-red-600'}`}>Biblioteca</button>
            <button onClick={() => setView('dashboard')} className={`font-medium transition-colors ${view === 'dashboard' ? 'text-red-600' : 'text-zinc-500 hover:text-red-600'}`}>Estatísticas</button>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => { setEditingManga(null); setShowMangaModal(true); }} className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-xl font-bold transition-all shadow-lg shadow-red-600/20 active:scale-95">
            <Icons.Plus /><span className="hidden sm:inline">Nova Obra</span>
          </button>
          <div className="group relative">
            <img src={user.avatarUrl} className="w-10 h-10 rounded-full border-2 border-zinc-200 cursor-pointer hover:border-red-500 transition-colors" />
            <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-zinc-200 rounded-xl shadow-xl hidden group-hover:block p-2 animate-in slide-in-from-top-2 duration-200">
              <p className="px-4 py-2 text-sm text-zinc-600 border-b border-zinc-100 mb-2 truncate font-medium">{user.name}</p>
              <button onClick={handleLogout} className="w-full text-left px-4 py-2 hover:bg-zinc-50 rounded-lg text-red-600 text-sm font-bold">Sair</button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow p-4 md:p-8 max-w-7xl mx-auto w-full">
        {view === 'grid' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-grow w-full space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Pesquisar</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"><Icons.Search /></span>
                  <input type="text" placeholder="Título, autor..." className="w-full bg-zinc-50 border border-zinc-200 p-3 pl-12 rounded-2xl outline-none focus:border-red-500 transition-all text-zinc-900" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>
              <div className="w-full md:w-48 space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Gênero</label>
                <select className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-2xl outline-none focus:border-red-500 text-zinc-900" value={filterGenre} onChange={(e) => setFilterGenre(e.target.value)}>
                  <option value="All">Todos</option>
                  {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="w-full md:w-48 space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Status</label>
                <select className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-2xl outline-none focus:border-red-500 text-zinc-900" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                  <option value="All">Qualquer</option>
                  {Object.values(MangaStatus).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="w-full md:w-48 space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Ordenar</label>
                <select className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-2xl outline-none focus:border-red-500 text-zinc-900" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="newest">Mais recentes</option>
                  <option value="oldest">Mais antigos</option>
                  <option value="alphabetical">A-Z</option>
                </select>
              </div>
            </div>
            {filteredMangas.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {filteredMangas.map(manga => <MangaCard key={manga.id} manga={manga} onClick={() => { setSelectedMangaId(manga.id); setView('details'); }} onToggleFav={handleToggleFav} />)}
              </div>
            ) : (
              <div className="py-24 text-center">
                 <div className="text-zinc-200 mb-4 inline-block p-8 rounded-full bg-white border border-zinc-100"><Icons.Library /></div>
                 <h2 className="text-2xl font-bold text-zinc-400">Nenhum mangá encontrado</h2>
              </div>
            )}
          </div>
        )}

        {view === 'details' && selectedManga && (
          <div className="space-y-12 animate-in slide-in-from-bottom-4 duration-500 pb-20">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="w-full md:w-72 shrink-0 group">
                <div className="relative rounded-2xl overflow-hidden shadow-xl border-4 border-white group-hover:border-red-500 transition-colors">
                  <img src={selectedManga.mainCoverUrl} className="w-full aspect-[2/3] object-cover" />
                </div>
              </div>
              <div className="flex-grow space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <Badge status={selectedManga.status} />
                      <span className="text-zinc-400 text-sm font-bold uppercase tracking-tighter">{selectedManga.publisher} • {selectedManga.releaseYear}</span>
                    </div>
                    <h1 className="text-5xl font-manga text-zinc-900 uppercase tracking-wider">{selectedManga.title}</h1>
                    <p className="text-xl text-zinc-500 italic font-medium">por {selectedManga.author}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => { setEditingManga(selectedManga); setShowMangaModal(true); }} className="p-3 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 text-zinc-600 transition-colors shadow-sm"><Icons.Edit /></button>
                    <button onClick={() => setMangaToDeleteId(selectedManga.id)} className="p-3 bg-white border border-red-100 rounded-xl hover:bg-red-50 text-red-500 transition-colors shadow-sm"><Icons.Delete /></button>
                    {selectedManga.pdfLink && <a href={selectedManga.pdfLink} target="_blank" className="flex items-center gap-2 bg-red-50 text-red-600 px-6 py-3 rounded-xl font-bold border border-red-100 hover:bg-red-600 hover:text-white transition-all shadow-sm"><Icons.ExternalLink /> PDF Coleção</a>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">{selectedManga.genres.map(g => <span key={g} className="px-3 py-1 bg-white text-zinc-600 border border-zinc-200 rounded-lg text-sm font-bold shadow-sm">{g}</span>)}</div>
                <div className="bg-zinc-100/80 border border-zinc-200 p-6 rounded-2xl shadow-inner">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Sinopse</h3>
                  <p className="text-zinc-700 leading-relaxed text-lg font-light italic">"{selectedManga.synopsis}"</p>
                </div>
              </div>
            </div>
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
                <h2 className="text-3xl font-manga text-zinc-900 tracking-widest uppercase flex items-center gap-3">Volumes <span className="text-red-600 bg-red-50 px-3 py-1 rounded-full text-lg">{selectedMangaVolumes.length}</span></h2>
                <button onClick={() => { setEditingVolume(null); setShowVolumeModal(true); }} className="bg-white hover:bg-red-600 text-zinc-600 hover:text-white border border-zinc-200 hover:border-red-500 px-6 py-2 rounded-xl font-bold transition-all active:scale-95 flex items-center gap-2 shadow-sm"><Icons.Plus /> Adicionar Volume</button>
              </div>
              {selectedMangaVolumes.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                  {selectedMangaVolumes.map(vol => (
                    <div key={vol.id} className="group flex flex-col gap-3" onClick={() => { setEditingVolume(vol); setShowVolumeModal(true); }}>
                      <div className="relative aspect-[2/3] rounded-xl overflow-hidden shadow-md border-2 border-white group-hover:border-red-500 transition-all cursor-pointer">
                        <img src={vol.coverUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                           {vol.pdfUrl && <a href={vol.pdfUrl} target="_blank" onClick={(e) => e.stopPropagation()} className="w-full bg-red-600 text-white text-xs font-bold py-2 rounded-lg text-center hover:bg-red-500 shadow-md">LER PDF</a>}
                        </div>
                        <div className="absolute top-2 left-2 bg-red-600 text-white font-manga px-3 py-1 rounded shadow-lg text-lg">#{vol.number}</div>
                        <div className="absolute top-2 right-2 p-1 bg-white/80 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-zinc-600 shadow-sm">
                          <Icons.Edit />
                        </div>
                      </div>
                      <div className="px-1 text-center">
                        <h4 className="font-bold text-sm truncate uppercase tracking-tighter text-zinc-800">{vol.title || `Volume ${vol.number}`}</h4>
                        <p className="text-xs text-zinc-400 font-medium">{vol.pages} págs • {vol.releaseYear}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center bg-white border-2 border-dashed border-zinc-100 rounded-3xl">
                   <p className="text-zinc-400 text-lg font-medium">Nenhum volume cadastrado.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'dashboard' && (
          <div className="space-y-12 animate-in fade-in duration-500 pb-20">
            <h1 className="text-4xl font-manga text-zinc-900 uppercase tracking-widest">Dashboard de Colecionador</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 opacity-10 text-zinc-200 group-hover:scale-110 transition-transform"><Icons.Book /></div>
                <h3 className="text-zinc-400 uppercase font-bold text-xs tracking-widest mb-2">Total de Mangás</h3>
                <p className="text-6xl font-manga text-red-600">{stats.total}</p>
              </div>
              <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 opacity-10 text-zinc-200 group-hover:scale-110 transition-transform"><Icons.Library /></div>
                <h3 className="text-zinc-400 uppercase font-bold text-xs tracking-widest mb-2">Volumes Totais</h3>
                <p className="text-6xl font-manga text-blue-600">{stats.vols}</p>
              </div>
              <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 opacity-10 text-zinc-200 group-hover:scale-110 transition-transform"><Icons.Heart active /></div>
                <h3 className="text-zinc-400 uppercase font-bold text-xs tracking-widest mb-2">Favoritos</h3>
                <p className="text-6xl font-manga text-purple-600">{mangas.filter(m => m.favorite).length}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
               <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
                 <h3 className="text-xl font-manga uppercase tracking-widest mb-8 text-zinc-500">Dados e Backup</h3>
                 <div className="space-y-4">
                    <p className="text-zinc-500 text-sm font-medium">Suas alterações são salvas automaticamente no navegador.</p>
                    <div className="flex flex-wrap gap-4">
                      <button onClick={exportData} className="flex-grow bg-zinc-100 hover:bg-zinc-200 text-zinc-900 px-6 py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border border-zinc-200">
                        Exportar Backup (JSON)
                      </button>
                      <button onClick={() => fileInputRef.current?.click()} className="flex-grow bg-red-50 hover:bg-red-100 text-red-600 px-6 py-4 rounded-2xl font-bold transition-all border border-red-100 flex items-center justify-center gap-2">
                        Importar Backup
                      </button>
                      <input type="file" ref={fileInputRef} onChange={importData} className="hidden" accept=".json" />
                    </div>
                    <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-2xl flex items-center gap-3">
                       <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                       <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Persistência Ativa: Armazenamento Local</span>
                    </div>
                 </div>
               </div>
               <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
                  <h3 className="text-xl font-manga uppercase tracking-widest mb-8 text-zinc-500">Atividade Recente</h3>
                  <div className="space-y-4">
                    {mangas.slice(0, 5).map(m => (
                      <div key={m.id} className="flex items-center gap-4 p-3 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-zinc-200" onClick={() => { setSelectedMangaId(m.id); setView('details'); }}>
                        <img src={m.mainCoverUrl} className="w-12 h-16 object-cover rounded shadow-sm border border-zinc-100" />
                        <div>
                          <h4 className="font-bold text-sm uppercase text-zinc-800">{m.title}</h4>
                          <p className="text-xs text-zinc-400 font-medium">Adicionado em {new Date(m.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
               </div>
            </div>
          </div>
        )}
      </main>

      {showMangaModal && (
        <Modal title={editingManga ? "Editar Obra" : "Nova Obra"} onClose={() => { setShowMangaModal(false); setEditingManga(null); }}>
          <form onSubmit={handleAddManga} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-2">
                 <label className="text-xs font-bold text-zinc-400 uppercase">Título</label>
                 <input name="title" required defaultValue={editingManga?.title} placeholder="Ex: Death Note" className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
               </div>
               <div className="space-y-2">
                 <label className="text-xs font-bold text-zinc-400 uppercase">Autor</label>
                 <input name="author" required defaultValue={editingManga?.author} placeholder="Ex: Tsugumi Ohba" className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
               </div>
               <div className="space-y-2">
                 <label className="text-xs font-bold text-zinc-400 uppercase">Editora</label>
                 <input name="publisher" required defaultValue={editingManga?.publisher} placeholder="Ex: Shueisha" className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
               </div>
               <div className="space-y-2">
                 <label className="text-xs font-bold text-zinc-400 uppercase">Ano de Lançamento</label>
                 <input name="year" type="number" defaultValue={editingManga?.releaseYear || 2024} required className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
               </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase">Gêneros (separados por vírgula)</label>
              <input name="genres" defaultValue={editingManga?.genres.join(', ')} placeholder="Ação, Aventura, Mistério" className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-zinc-400 uppercase">Sinopse</label>
                <button type="button" onClick={() => { const title = (document.getElementsByName('title')[0] as HTMLInputElement).value; handleAutoSynopsis(title); }} className="text-xs text-red-600 font-bold hover:underline flex items-center gap-1" disabled={isGeneratingSynopsis}>
                  {isGeneratingSynopsis ? "Gerando..." : "✨ Auto-gerar com AI"}
                </button>
              </div>
              <textarea id="synopsis-textarea" name="synopsis" rows={4} defaultValue={editingManga?.synopsis} className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 resize-none outline-none text-zinc-900"></textarea>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase">Status</label>
                <select name="status" defaultValue={editingManga?.status || MangaStatus.ONGOING} className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900">
                   {Object.values(MangaStatus).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase">URL da Capa Principal</label>
                <input name="coverUrl" defaultValue={editingManga?.mainCoverUrl} placeholder="https://..." className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
              </div>
            </div>
            <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase">Link para Coleção Digital (PDF/Drive)</label>
                <input name="pdfLink" defaultValue={editingManga?.pdfLink} placeholder="https://..." className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
            </div>
            <button type="submit" className="w-full bg-red-600 hover:bg-red-500 text-white py-4 rounded-xl font-bold transition-all text-lg font-manga uppercase tracking-widest shadow-lg active:scale-95">
              {editingManga ? "Salvar Alterações" : "Cadastrar Obra"}
            </button>
          </form>
        </Modal>
      )}

      {showVolumeModal && (
        <Modal title={editingVolume ? "Editar Volume" : "Adicionar Volume"} onClose={() => { setShowVolumeModal(false); setEditingVolume(null); }}>
           <form onSubmit={handleSaveVolume} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase">Número do Volume</label>
                  <input name="number" type="number" required defaultValue={editingVolume ? editingVolume.number : selectedMangaVolumes.length + 1} className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase">Ano Lançamento</label>
                  <input name="year" type="number" defaultValue={editingVolume ? editingVolume.releaseYear : new Date().getFullYear()} className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase">Título do Volume (Opcional)</label>
                <input name="title" defaultValue={editingVolume?.title} placeholder="Ex: O Retorno do Herói" className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase">Total de Páginas</label>
                  <input name="pages" type="number" defaultValue={editingVolume?.pages} placeholder="200" className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase">URL da Capa</label>
                  <input name="coverUrl" defaultValue={editingVolume?.coverUrl} placeholder="https://..." className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase">Link Direto para o PDF</label>
                <input name="pdfUrl" defaultValue={editingVolume?.pdfUrl} placeholder="https://..." className="w-full bg-zinc-50 border border-zinc-200 p-3 rounded-xl focus:border-red-500 outline-none text-zinc-900" />
              </div>
              
              <div className="flex gap-3">
                 {editingVolume && (
                   <button 
                     type="button" 
                     onClick={() => setVolumeToDeleteId(editingVolume.id)}
                     className="flex-1 bg-white hover:bg-red-50 text-red-600 border border-red-100 py-4 rounded-xl font-bold transition-all uppercase tracking-widest active:scale-95"
                   >
                     Excluir
                   </button>
                 )}
                 <button type="submit" className="flex-[2] bg-red-600 hover:bg-red-500 text-white py-4 rounded-xl font-bold transition-all text-lg font-manga uppercase tracking-widest shadow-lg active:scale-95">
                   {editingVolume ? "Atualizar Volume" : "Salvar Volume"}
                 </button>
              </div>
           </form>
        </Modal>
      )}

      {mangaToDeleteId && (
        <ConfirmDialog 
          title="Confirmar Exclusão"
          message="Tem certeza que deseja excluir esta obra e todos os seus volumes permanentemente?"
          onConfirm={confirmDeleteManga}
          onCancel={() => setMangaToDeleteId(null)}
        />
      )}

      {volumeToDeleteId && (
        <ConfirmDialog 
          title="Excluir Volume"
          message="Tem certeza que deseja remover este volume da coleção?"
          onConfirm={confirmDeleteVolume}
          onCancel={() => setVolumeToDeleteId(null)}
        />
      )}

      <footer className="py-12 border-t border-zinc-100 bg-white text-center text-zinc-400">
        <div className="max-w-7xl mx-auto px-4">
           <h4 className="font-manga text-2xl text-red-600/30 mb-4 tracking-[0.2em] uppercase">MangáList Digital</h4>
           <p className="text-sm font-medium">Desenvolvido com ❤️ para a comunidade otaku.</p>
           <p className="mt-4 text-[10px] uppercase tracking-widest font-bold text-zinc-300">© 2024 MangáList Labs • Versão Light</p>
        </div>
      </footer>
    </div>
  );
}
