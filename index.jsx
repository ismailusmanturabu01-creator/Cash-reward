import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot, updateDoc, increment, collection, addDoc } from 'firebase/firestore';
import { 
  Wallet, Tv, CheckCircle2, ShieldCheck, PlayCircle, Coins, 
  Target, Send, X, MessageCircle, Sparkles, 
  TrendingUp, RotateCw, ChevronUp, ChevronDown, Eraser, 
  Loader2, Dices, Trophy, Ghost, Zap
} from 'lucide-react';

// --- CONFIGURATION ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'cash-pro-v2';

const App = () => {
    const [user, setUser] = useState(null);
    const [userData, setUserData] = useState({ balance: 0, adsWatched: 0, uid: '' });
    const [activeTab, setActiveTab] = useState('EARN');
    const [isAdLoading, setIsAdLoading] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [inputMsg, setInputMsg] = useState('');
    const [game, setGame] = useState({ active: false, type: null, reward: 0, data: null });
    const chatEndRef = useRef(null);

    const MIN_WITHDRAWAL = 1000;

    useEffect(() => {
        const initAuth = async () => {
            try {
                if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                    await signInWithCustomToken(auth, __initial_auth_token);
                } else {
                    await signInAnonymously(auth);
                }
            } catch (e) { console.error("Auth error", e); }
        };
        initAuth();
        const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (!user) return;
        setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'userRegistry', user.uid), {
            uid: user.uid,
            lastSeen: new Date().toISOString()
        }, { merge: true });

        const unsubProfile = onSnapshot(doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data'), (snap) => {
            if (snap.exists()) setUserData(snap.data());
            else setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data'), { balance: 0, adsWatched: 0, uid: user.uid });
        });

        const unsubChat = onSnapshot(collection(db, 'artifacts', appId, 'users', user.uid, 'messages'), (snap) => {
            const msgs = snap.docs.map(d => d.data()).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
            setMessages(msgs);
            setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        });

        return () => { unsubProfile(); unsubChat(); };
    }, [user]);

    const runAdLoop = async () => {
        setIsAdLoading(true);
        await new Promise(r => setTimeout(r, 1800)); // Slightly longer for 60% rev logic
        if (user) {
            await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data'), {
                adsWatched: increment(1)
            });
        }
        setIsAdLoading(false);
    };

    const handlePlayGame = async (type, reward) => {
        await runAdLoop();
        let gameData = null;
        if (type === 'highlow') gameData = Math.floor(Math.random() * 12) + 1;
        if (type === 'dice') gameData = [1, 2, 3, 4, 5, 6];
        
        setGame({ active: true, type, reward, data: gameData });
    };

    const finishGame = async (playerChoice) => {
        let win = false;
        
        if (game.type === 'flip') win = Math.random() > 0.5;
        if (game.type === 'scratch') win = Math.random() > 0.6;
        if (game.type === 'dice') win = Math.random() > 0.7;
        if (game.type === 'highlow') {
            const nextVal = Math.floor(Math.random() * 12) + 1;
            win = (playerChoice === 'high' && nextVal >= game.data) || (playerChoice === 'low' && nextVal <= game.data);
        }
        if (game.type === 'ghost') win = Math.random() > 0.4;

        setGame({ active: false, type: null, reward: 0, data: null });
        await runAdLoop(); // Exit ad loop
        
        if (win && user) {
            await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data'), {
                balance: increment(game.reward)
            });
        }
    };

    const sendChat = async (e) => {
        e.preventDefault();
        if (!inputMsg.trim() || !user) return;
        const text = inputMsg;
        setInputMsg('');
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'messages'), {
            text, sender: 'user', timestamp: new Date().toISOString()
        });
    };

    if (!user) return <div className="h-screen bg-slate-950 flex flex-col items-center justify-center text-teal-400"><Loader2 className="animate-spin mb-4" size={40} /><p className="text-[10px] font-black uppercase tracking-widest">Revenue Syncing...</p></div>;

    return (
        <div className="max-w-md mx-auto bg-slate-950 min-h-screen text-slate-100 font-sans">
            <header className="p-6 pb-0">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-black italic tracking-tighter">CASH<span className="text-teal-400">PRO</span></h1>
                    <div className="bg-white/5 border border-white/10 px-4 py-2 rounded-full flex items-center gap-2">
                        <Zap size={12} className="text-teal-400 fill-teal-400" />
                        <span className="text-[10px] font-black text-teal-400 uppercase tracking-widest">60% Rev Share</span>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-8 rounded-[40px] shadow-2xl relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 opacity-10 rotate-12"><Coins size={120} /></div>
                    <p className="text-[10px] text-indigo-100 font-black uppercase tracking-[0.2em] mb-2">Current Balance</p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-black tracking-tighter">{userData.balance}</span>
                        <span className="text-sm font-bold text-indigo-200 uppercase">Coins</span>
                    </div>
                </div>
            </header>

            <nav className="flex px-6 mt-8 gap-3">
                {['EARN', 'GAMES', 'CASH'].map(t => (
                    <button key={t} onClick={() => setActiveTab(t)}
                        className={`flex-1 py-4 text-[11px] font-black tracking-widest rounded-2xl transition-all border ${activeTab === t ? 'bg-white text-slate-950 border-white shadow-xl scale-105' : 'bg-white/5 text-slate-500 border-white/5'}`}>{t}</button>
                ))}
            </nav>

            <main className="p-6 space-y-4 pb-24">
                {activeTab === 'EARN' && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                        <EarnRow icon={<Send className="text-sky-400"/>} title="Telegram Task" sub="Verify & Earn" reward={50} onClick={() => window.open('https://t.me/YouTubemonitizebybot', '_blank')} />
                        <EarnRow icon={<Tv className="text-teal-400"/>} title="Bonus Ad Loop" sub="Instant Credit" reward={15} onClick={runAdLoop} />
                    </div>
                )}

                {activeTab === 'GAMES' && (
                    <div className="grid grid-cols-1 gap-3 animate-in fade-in slide-in-from-bottom-4">
                        <GameTile icon={<RotateCw className="text-teal-400"/>} title="Lucky Flip" reward={40} onClick={() => handlePlayGame('flip', 40)} />
                        <GameTile icon={<ChevronUp className="text-indigo-400"/>} title="High/Low Cards" reward={60} onClick={() => handlePlayGame('highlow', 60)} />
                        <GameTile icon={<Dices className="text-orange-400"/>} title="Double Dice" reward={80} onClick={() => handlePlayGame('dice', 80)} />
                        <GameTile icon={<Ghost className="text-purple-400"/>} title="Ghost Hunter" reward={55} onClick={() => handlePlayGame('ghost', 55)} />
                        <GameTile icon={<Eraser className="text-pink-400"/>} title="Golden Scratch" reward={120} onClick={() => handlePlayGame('scratch', 120)} />
                    </div>
                )}

                {activeTab === 'CASH' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                        <div className="bg-slate-900 border border-white/5 p-8 rounded-[40px] text-center">
                            <TrendingUp className="mx-auto mb-4 text-slate-600" size={32} />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Withdrawal Progress</p>
                            <div className="w-full bg-white/5 h-2 rounded-full mb-3 overflow-hidden"><div className="bg-teal-400 h-full transition-all" style={{width: `${Math.min((userData.balance/MIN_WITHDRAWAL)*100, 100)}%`}}></div></div>
                            <div className="flex justify-between text-[10px] font-black uppercase">
                                <span className="text-teal-400">{userData.balance} Coins</span>
                                <span className="text-slate-600">Goal: {MIN_WITHDRAWAL}</span>
                            </div>
                        </div>
                        <button disabled={userData.balance < MIN_WITHDRAWAL} className={`w-full py-6 rounded-3xl font-black text-sm tracking-widest transition-all ${userData.balance >= MIN_WITHDRAWAL ? 'bg-teal-400 text-slate-950' : 'bg-white/5 text-slate-700'}`}>CASH OUT NOW</button>
                    </div>
                )}
            </main>

            {/* Overlays */}
            {isAdLoading && (
                <div className="fixed inset-0 z-[100] bg-slate-950/90 flex flex-col items-center justify-center animate-in fade-in">
                    <div className="relative">
                      <Loader2 className="text-teal-400 animate-spin mb-6" size={56} />
                      <Trophy className="absolute top-4 left-4 text-teal-400/20" size={24} />
                    </div>
                    <p className="font-black text-xs uppercase tracking-[0.4em] text-teal-400">Verifying Ad Impression...</p>
                </div>
            )}

            {game.active && (
                <div className="fixed inset-0 z-[80] bg-slate-950 flex items-center justify-center p-6 animate-in zoom-in-95">
                    <div className="bg-slate-900 border border-white/10 w-full max-w-sm rounded-[48px] p-10 text-center shadow-2xl">
                        <div className="mb-6 flex justify-center">{getGameIcon(game.type)}</div>
                        <h2 className="text-3xl font-black mb-2 italic tracking-tighter uppercase">{game.type === 'highlow' ? `Card: ${game.data}` : 'Your Turn'}</h2>
                        <p className="text-slate-500 font-bold text-[10px] uppercase mb-8 tracking-widest">Potential: {game.reward} Coins</p>
                        
                        <div className="grid grid-cols-2 gap-4">
                            {game.type === 'highlow' ? (
                                <>
                                    <button onClick={() => finishGame('high')} className="bg-white/5 py-8 rounded-[32px] border border-white/5 hover:border-teal-500 font-black">HIGHER</button>
                                    <button onClick={() => finishGame('low')} className="bg-white/5 py-8 rounded-[32px] border border-white/5 hover:border-teal-500 font-black">LOWER</button>
                                </>
                            ) : (
                                <>
                                    <button onClick={() => finishGame()} className="bg-white/5 py-10 rounded-[32px] border border-white/5 hover:border-teal-500 font-black text-xl uppercase">{game.type === 'flip' ? 'Heads' : 'Left'}</button>
                                    <button onClick={() => finishGame()} className="bg-white/5 py-10 rounded-[32px] border border-white/5 hover:border-teal-500 font-black text-xl uppercase">{game.type === 'flip' ? 'Tails' : 'Right'}</button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {isChatOpen && (
                <div className="fixed inset-0 z-[90] bg-slate-950 flex flex-col animate-in slide-in-from-bottom">
                    <div className="p-6 border-b border-white/5 flex justify-between items-center">
                        <h3 className="font-black text-indigo-400 uppercase tracking-widest text-xs italic">Live Help</h3>
                        <button onClick={() => setIsChatOpen(false)} className="bg-white/5 p-3 rounded-full"><X size={20} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-6 space-y-4">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] p-5 rounded-[28px] text-sm ${m.sender === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-800 text-slate-200 rounded-tl-none border border-white/5'}`}>{m.text}</div>
                            </div>
                        ))}
                        <div ref={chatEndRef} />
                    </div>
                    <form onSubmit={sendChat} className="p-6 bg-slate-900 flex gap-3 pb-10">
                        <input value={inputMsg} onChange={e => setInputMsg(e.target.value)} placeholder="Type message..." className="flex-1 bg-black border border-white/5 rounded-2xl px-6 py-4 text-sm focus:outline-none" />
                        <button className="bg-indigo-600 p-4 rounded-2xl"><Send size={20} /></button>
                    </form>
                </div>
            )}

            {!isChatOpen && <button onClick={() => setIsChatOpen(true)} className="fixed bottom-8 right-8 bg-indigo-600 p-5 rounded-full shadow-2xl z-40"><MessageCircle size={24} /></button>}
        </div>
    );
};

const EarnRow = ({ icon, title, sub, reward, onClick }) => (
    <div onClick={onClick} className="bg-slate-900 border border-white/5 p-6 rounded-[32px] flex items-center gap-5 hover:bg-slate-800/50 cursor-pointer group">
        <div className="bg-white/5 p-4 rounded-2xl group-hover:scale-110 transition-all">{icon}</div>
        <div className="flex-1"><h4 className="font-black text-sm">{title}</h4><p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{sub}</p></div>
        <div className="text-right"><p className="text-xs font-black text-teal-400">+{reward}</p></div>
    </div>
);

const GameTile = ({ icon, title, reward, onClick }) => (
    <div onClick={onClick} className="bg-slate-900 border border-white/5 p-5 rounded-[30px] flex justify-between items-center hover:border-teal-500/30 cursor-pointer group">
        <div className="flex items-center gap-4">
            <div className="bg-white/5 p-3 rounded-xl group-hover:rotate-12 transition-all">{icon}</div>
            <div><h4 className="font-black text-sm">{title}</h4><p className="text-[9px] text-slate-600 font-bold uppercase">Multi-Ad Reward</p></div>
        </div>
        <span className="bg-teal-500/10 text-teal-400 px-4 py-2 rounded-xl font-black text-xs border border-teal-500/20">+{reward}</span>
    </div>
);

const getGameIcon = (type) => {
    if (type === 'flip') return <RotateCw size={48} className="text-teal-400" />;
    if (type === 'highlow') return <Trophy size={48} className="text-indigo-400" />;
    if (type === 'dice') return <Dices size={48} className="text-orange-400" />;
    if (type === 'ghost') return <Ghost size={48} className="text-purple-400" />;
    return <Eraser size={48} className="text-pink-400" />;
}

export default App;
