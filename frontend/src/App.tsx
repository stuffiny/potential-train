/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  ChevronRight, 
  Handshake, 
  LayoutGrid, 
  Clock, 
  History, 
  Wallet, 
  Users, 
  Bell, 
  Bug, 
  Globe,
  X,
  Check,
  Box,
  Megaphone,
  User,
  Star,
  Info,
  DollarSign,
  ShoppingCart,
  BarChart3,
  Upload,
  Copy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Define Telegram WebApp types
interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

interface TelegramWebApp {
  initDataUnsafe: {
    user?: TelegramUser;
    start_param?: string;
  };
  ready: () => void;
  expand: () => void;
  openTelegramLink: (url: string) => void;
  HapticFeedback: {
    notificationOccurred: (type: 'success' | 'warning' | 'error') => void;
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  };
}

declare global {
  interface Window {
    Telegram: {
      WebApp: TelegramWebApp;
    };
  }
}

type Screen = 'home' | 'create_deal' | 'board';
type Language = 'ru' | 'en';

export default function App() {
  const [user, setUser] = useState<TelegramUser | null>(null);
  const [dbUser, setDbUser] = useState<any>(null);
  const [screen, setScreen] = useState<Screen>('home');
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('app_lang');
    return (saved as Language) || 'ru';
  });
  const [hasSelectedLanguage, setHasSelectedLanguage] = useState(() => !!localStorage.getItem('app_lang'));
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(!localStorage.getItem('app_lang'));
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isReferralModalOpen, setIsReferralModalOpen] = useState(false);
  const [isDealModalOpen, setIsDealModalOpen] = useState(false);
  const [isAdCreateModalOpen, setIsAdCreateModalOpen] = useState(false);
  const [currentDeal, setCurrentDeal] = useState<any>(null);
  const [ads, setAds] = useState<any[]>([]);
  const [adForm, setAdForm] = useState({ title: '', content: '' });
  const [reportForm, setReportForm] = useState({ title: '', description: '' });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [historyTab, setHistoryTab] = useState<'seller' | 'buyer'>('seller');
  const [referralLevel, setReferralLevel] = useState(1);
  const [walletInput, setWalletInput] = useState('');
  const [dealForm, setDealForm] = useState({
    name: '',
    type: 'normal',
    amount: '',
    feePayer: 'buyer',
    extraInfo: ''
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [createdDealId, setCreatedDealId] = useState<string | null>(null);
  const [botUsername, setBotUsername] = useState('TrustGuarantBot');
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [userDeals, setUserDeals] = useState<any[]>([]);
  const appUrl = window.location.origin;



  const handleOpenChannel = () => {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.openTelegramLink(`https://t.me/${botUsername}`);
    }
  };

  useEffect(() => {
    const fetchBotInfo = async () => {
      try {
        const res = await fetch('/api/bot-info');
        const data = await res.json();
        if (data.username) setBotUsername(data.username);
      } catch (e) {
        console.error("Bot info fetch error:", e);
      }
    };
    fetchBotInfo();
  }, []);

  const fetchUserDeals = async (userId: number) => {
    try {
      const res = await fetch(`/api/deals/user/${userId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setUserDeals(data);
      }
    } catch (e) {
      console.error("User deals fetch error:", e);
    }
  };

  const fetchUserPhoto = async (userId: number) => {
    try {
      const res = await fetch(`/api/user/${userId}/photo`);
      const data = await res.json();
      if (data.photoUrl) setUserPhoto(data.photoUrl);
    } catch (e) {
      console.error("User photo fetch error:", e);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    if (window.Telegram?.WebApp) {
      (window.Telegram.WebApp as any).HapticFeedback.notificationOccurred(type);
    }
  };

  useEffect(() => {
    if (isLanguageModalOpen || isReportModalOpen || isProfileModalOpen || isWalletModalOpen || isHistoryModalOpen || isReferralModalOpen || isDealModalOpen || isAdCreateModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isLanguageModalOpen, isReportModalOpen, isProfileModalOpen, isWalletModalOpen, isHistoryModalOpen, isReferralModalOpen, isDealModalOpen, isAdCreateModalOpen]);

  const fetchDbUser = async (userId: number) => {
    try {
      const res = await fetch(`/api/user/${userId}`);
      const data = await res.json();
      if (!data.error) {
        setDbUser(data);
        setWalletInput(data.wallet_address || '');
      }
    } catch (e) {
      console.error("Fetch user error:", e);
    }
  };

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      tg.ready();
      tg.expand();
      if (tg.initDataUnsafe?.user) {
        setUser(tg.initDataUnsafe.user);
        fetchDbUser(tg.initDataUnsafe.user.id);
        fetchUserDeals(tg.initDataUnsafe.user.id);
        if (tg.initDataUnsafe.user.photo_url) {
          setUserPhoto(tg.initDataUnsafe.user.photo_url);
        } else {
          fetchUserPhoto(tg.initDataUnsafe.user.id);
        }
      } else {
        // Fallback for testing outside Telegram if needed, but in production it will be dynamic
        // fetchDbUser(7380616001); 
      }

      // Check for start_param
      const startParam = tg.initDataUnsafe?.start_param;
      if (startParam && startParam.startsWith('deal-')) {
        const dealId = startParam.replace('deal-', '');
        openDeal(dealId);
      } else if (startParam && startParam.startsWith('ref-')) {
        const referrerId = startParam.replace('ref-', '');
        // TODO: Handle referral logic (e.g., store referrerId in session/cookie)
        console.log("Referral ID:", referrerId);
      }

      // Check for deal parameter (legacy/direct URL)
      const params = new URLSearchParams(window.location.search);
      const dealId = params.get('deal');
      if (dealId) {
        openDeal(dealId);
      }
    }
  }, []);

  const handleSaveWallet = async () => {
    if (!user) return;
    if (!walletInput.trim()) {
      showToast(language === 'ru' ? 'Введите адрес кошелька' : 'Enter wallet address', 'error');
      return;
    }
    try {
      const res = await fetch('/api/user/wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, walletAddress: walletInput })
      });
      if (res.ok) {
        showToast(language === 'ru' ? 'Кошелек сохранен' : 'Wallet saved');
        fetchDbUser(user.id);
        setIsWalletModalOpen(false);
      } else {
        showToast(language === 'ru' ? 'Ошибка сохранения' : 'Save error', 'error');
      }
    } catch (e) {
      console.error("Save wallet error:", e);
      showToast(language === 'ru' ? 'Ошибка сохранения' : 'Save error', 'error');
    }
  };

  const handleCreateDeal = async () => {
    if (!user) return;
    if (!dealForm.name || !dealForm.amount) {
      showToast(language === 'ru' ? 'Заполните все поля' : 'Fill all fields', 'error');
      return;
    }
    const amount = parseFloat(dealForm.amount);
    if (isNaN(amount) || amount < 0.1) {
      showToast(language === 'ru' ? 'Минимальная сумма 0.1 TON' : 'Min amount 0.1 TON', 'error');
      return;
    }

    try {
      const res = await fetch('/api/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: user.id,
          ...dealForm,
          amount: amount
        })
      });
      if (res.ok) {
        const data = await res.json();
        setCreatedDealId(data.id);
        if (user) fetchUserDeals(user.id);
        showToast(language === 'ru' ? 'Сделка создана' : 'Deal created');
      } else {
        showToast(language === 'ru' ? 'Ошибка при создании' : 'Creation error', 'error');
      }
    } catch (e) {
      console.error("Create deal error:", e);
      showToast(language === 'ru' ? 'Ошибка сети' : 'Network error', 'error');
    }
  };

  const handleDealAction = async (action: string) => {
    if (!user || !currentDeal) return;
    try {
      await fetch(`/api/deals/${currentDeal.id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, userId: user.id })
      });
      // Refresh deal
      const res = await fetch(`/api/deals/${currentDeal.id}`);
      const data = await res.json();
      setCurrentDeal(data);
      fetchDbUser(user.id);
    } catch (e) {
      console.error("Deal action error:", e);
    }
  };

  const openDeal = async (id: string) => {
    try {
      const res = await fetch(`/api/deals/${id}`);
      const data = await res.json();
      if (!data.error) {
        setCurrentDeal(data);
        setIsDealModalOpen(true);
      }
    } catch (e) {
      console.error("Open deal error:", e);
    }
  };

  const fetchAds = async () => {
    try {
      const res = await fetch('/api/ads');
      const data = await res.json();
      setAds(data);
    } catch (e) {
      console.error("Fetch ads error:", e);
    }
  };

  useEffect(() => {
    if (screen === 'board') {
      fetchAds();
    }
  }, [screen]);

  const handleSendReport = async () => {
    if (!user) return;
    if (!reportForm.title || !reportForm.description) {
      showToast(language === 'ru' ? 'Заполните обязательные поля' : 'Fill required fields', 'error');
      return;
    }
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          title: reportForm.title,
          description: reportForm.description
        })
      });
      if (res.ok) {
        showToast(language === 'ru' ? 'Отчет отправлен' : 'Report sent');
        setIsReportModalOpen(false);
        setReportForm({ title: '', description: '' });
        setSelectedFiles([]);
      }
    } catch (e) {
      console.error("Send report error:", e);
    }
  };

  const handleCreateAd = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          title: adForm.title,
          content: adForm.content
        })
      });
      if (res.ok) {
        showToast(language === 'ru' ? 'Объявление опубликовано' : 'Ad published');
        setIsAdCreateModalOpen(false);
        setAdForm({ title: '', content: '' });
        fetchAds();
      }
    } catch (e) {
      console.error("Create ad error:", e);
    }
  };



  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      if (files.length + selectedFiles.length > 5) {
        showToast(language === 'ru' ? 'Максимум 5 файлов' : 'Max 5 files', 'error');
        return;
      }
      setSelectedFiles([...selectedFiles, ...files]);
    }
  };

  const t = {
    ru: {
      title: 'Trust Guarant',
      subtitle: 'Безопасные сделки',
      createDeal: 'Создать сделку',
      services: 'Сервисы',
      board: 'Доска объявлений',
      premarket: 'Создать премаркет сделку',
      myData: 'Мои данные',
      history: 'История моих сделок',
      wallet: 'Настроить кошелек',
      additional: 'Дополнительно',
      referral: 'Реферальная программа',
      news: 'Новости и обновления',
      language: 'Язык',
      cancel: 'Отмена',
      dealName: 'Название сделки',
      dealNamePlaceholder: 'Например: Покупка Plush Pepe #1',
      dealType: 'Тип сделки',
      typeNormal: 'Обычная',
      typeNormalDesc: 'Продажа товара или услуги',
      typeChannel: 'Продажа канала',
      typeChannelDesc: 'Продажа Telegram канала',
      amount: 'Сумма (TON)',
      minAmount: 'Минимальная сумма: 0.1 TON',
      whoPays: 'Кто оплачивает комиссию 2%?',
      buyer: 'Покупатель',
      buyerDesc: 'Покупатель платит сумму + комиссию',
      seller: 'Продавец',
      sellerDesc: 'Комиссия вычитается из суммы',
      serviceFee: 'Комиссия сервиса: 2%',
      extraInfo: 'Доп. информация (необязательно)',
      extraInfoPlaceholder: 'Дополнительная информация о товаре...',
      extraInfoLimit: 'До 20 символов · без ссылок и @username',
      main: 'ОСНОВНОЕ',
      sum: 'СУММА',
      reportTitle: 'Сообщить о проблеме',
      problemName: 'Название проблемы *',
      problemPlaceholder: 'Кратко опишите проблему',
      min3: 'Минимум 3 символа',
      detailedDesc: 'Подробное описание *',
      detailedPlaceholder: 'Опишите проблему подробнее: что произошло, когда это случилось, что вы ожидали...',
      min10: 'Минимум 10 символов',
      screenshots: 'Скриншоты (необязательно)',
      selectFiles: 'Выбрать файлы',
      noFiles: 'файлы не выбраны',
      max5: 'Вы можете прикрепить до 5 изображений',
      sendReport: 'Отправить отчёт',

      info: 'ИНФОРМАЦИЯ',
      username: 'Username',
      rating: 'Рейтинг',
      noRating: 'Нет оценок',
      telegramId: 'Telegram ID',
      statistics: 'СТАТИСТИКА',
      salesVolume: 'Объем продаж',
      purchaseVolume: 'Объем покупок',
      totalDeals: 'Всего сделок',
      dealsCompleted: 'завершено',
      dealsActive: 'активных',
      walletLabel: 'Кошелек',
      tonWallet: 'TON КОШЕЛЁК',
      balance: 'Баланс',
      walletAddress: 'Адрес TON кошелька',
      walletPlaceholder: 'UQxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      walletHint: 'Используется для получения выплат по сделкам',
      save: 'Сохранить',
      iAmSeller: 'Я продавец',
      iAmBuyer: 'Я покупатель',
      noDealsSeller: 'У вас пока нет сделок как продавец',
      noDealsBuyer: 'У вас пока нет сделок как покупатель',
      earnedFromRefs: 'Заработано с рефералов',
      totalRefVolume: 'Весь объём рефералов',
      friendsInvited: 'Приглашено друзей',
      refDeals: 'Сделок рефералов',
      yourLevel: 'ВАШ УРОВЕНЬ',
      commission: 'Комиссия',
      volume: 'Объём',
      required: 'Требуется',
      yourRefLink: 'ВАША РЕФЕРАЛЬНАЯ ССЫЛКА',
      copy: 'Копировать',
      dealDetails: 'ДЕТАЛИ СДЕЛКИ',
      status: 'Статус',
      statusCreated: 'Создана',
      statusPaid: 'Оплачена',
      statusInGuarantor: 'У гаранта',
      statusCompleted: 'Завершена',
      pay: 'Оплатить',
      transferToGuarantor: 'Передать гаранту',
      releaseFunds: 'Выплатить продавцу',
      dealLink: 'Ссылка на сделку',
      copyLink: 'Копировать ссылку',
      back: 'Назад'
    },
    en: {
      title: 'Trust Guarant',
      subtitle: 'Secure Deals',
      createDeal: 'Create Deal',
      services: 'Services',
      board: 'Bulletin Board',
      premarket: 'Create Premarket Deal',
      myData: 'My Data',
      history: 'My Deal History',
      wallet: 'Setup Wallet',
      additional: 'Additional',
      referral: 'Referral Program',
    dealHistory: 'Deal History',
    noDeals: 'No deals yet.',

      news: 'News & Updates',
      language: 'Language',
      cancel: 'Cancel',
      dealName: 'Deal Name',
      dealNamePlaceholder: 'Example: Buying Plush Pepe #1',
      dealType: 'Deal Type',
      typeNormal: 'Normal',
      typeNormalDesc: 'Sale of goods or services',
      typeChannel: 'Channel Sale',
      typeChannelDesc: 'Sale of Telegram channel',
      amount: 'Amount (TON)',
      minAmount: 'Minimum amount: 0.1 TON',
      whoPays: 'Who pays the 2% fee?',
      buyer: 'Buyer',
      buyerDesc: 'Buyer pays amount + fee',
      seller: 'Seller',
      sellerDesc: 'Fee is deducted from amount',
      serviceFee: 'Service fee: 2%',
      extraInfo: 'Extra info (optional)',
      extraInfoPlaceholder: 'Additional info about product...',
      extraInfoLimit: 'Up to 20 chars · no links or @username',
      main: 'MAIN',
      sum: 'AMOUNT',
      reportTitle: 'Report a Problem',
      problemName: 'Problem Name *',
      problemPlaceholder: 'Briefly describe the problem',
      min3: 'Minimum 3 characters',
      detailedDesc: 'Detailed Description *',
      detailedPlaceholder: 'Describe the problem in detail: what happened, when it happened, what you expected...',
      min10: 'Minimum 10 characters',
      screenshots: 'Screenshots (optional)',
      selectFiles: 'Select files',
      noFiles: 'no files selected',
      max5: 'You can attach up to 5 images',
      sendReport: 'Send Report',

      info: 'INFORMATION',
      username: 'Username',
      rating: 'Rating',
      noRating: 'No ratings',
      telegramId: 'Telegram ID',
      statistics: 'STATISTICS',
      salesVolume: 'Sales Volume',
      purchaseVolume: 'Purchase Volume',
      totalDeals: 'Total Deals',
      dealsCompleted: 'completed',
      dealsActive: 'active',
      walletLabel: 'Wallet',
      tonWallet: 'TON WALLET',
      balance: 'Balance',
      walletAddress: 'TON Wallet Address',
      walletPlaceholder: 'UQxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      walletHint: 'Used for receiving payments for deals',
      save: 'Save',
      iAmSeller: 'I am seller',
      iAmBuyer: 'I am buyer',
      noDealsSeller: 'You have no deals as a seller yet',
      noDealsBuyer: 'You have no deals as a buyer yet',
      earnedFromRefs: 'Earned from referrals',
      totalRefVolume: 'Total referral volume',
      friendsInvited: 'Friends invited',
      refDeals: 'Referral deals',
      yourLevel: 'YOUR LEVEL',
      commission: 'Commission',
      volume: 'Volume',
      required: 'Required',
      yourRefLink: 'YOUR REFERRAL LINK',
      copy: 'Copy',
      dealDetails: 'DEAL DETAILS',
      status: 'Status',
      statusCreated: 'Created',
      statusPaid: 'Paid',
      statusInGuarantor: 'In Guarantor',
      statusCompleted: 'Completed',
      pay: 'Pay',
      transferToGuarantor: 'Transfer to Guarantor',
      releaseFunds: 'Release to Seller',
      dealLink: 'Deal Link',
      copyLink: 'Copy Link',
      back: 'Back'
    }
  }[language];





  if (dbUser?.is_banned) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
          <X className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold mb-2 uppercase tracking-tight">Доступ ограничен</h1>
        <p className="text-zinc-500 text-sm max-w-[240px]">Ваш аккаунт был заблокирован за нарушение правил сервиса.</p>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen bg-[#0F0F10] text-white font-sans overflow-hidden relative no-select"
      onContextMenu={(e) => e.preventDefault()}
    >
      <AnimatePresence mode="wait">
        {screen === 'home' ? (
          <motion.div
            key="home"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex flex-col items-center p-4 pb-10 min-h-screen"
          >
            {/* Header */}
            <header className="w-full max-w-md flex flex-col items-center mt-6 mb-8">
              <div className="flex items-center gap-2 mb-1">
                <Handshake className="w-8 h-8" />
                <h1 className="text-xl font-bold tracking-tight uppercase">{t.title}</h1>
              </div>
              <p className="text-zinc-500 text-sm font-medium">{t.subtitle}</p>
            </header>

            <main className="w-full max-w-md space-y-6">
              {/* Profile Card */}
              <motion.div 
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsProfileModalOpen(true)}
                className="bg-[#1C1C1E] rounded-2xl p-4 flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700/50">
                    {userPhoto ? (
                      <img 
                        src={userPhoto} 
                        alt="Profile" 
                        className="w-full h-full object-cover no-save"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-zinc-800">
                        <User className="w-6 h-6 text-zinc-600" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold leading-tight">
                      {user ? `${user.first_name} ${user.last_name || ''}` : '...'}
                    </h2>
                    <p className="text-zinc-500 text-sm">
                      {user?.username ? `@${user.username}` : user?.id ? `ID: ${user.id}` : '@username'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="text-zinc-600 w-5 h-5" />
              </motion.div>

              {/* Primary Action Button */}
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setScreen('create_deal')}
                className="w-full bg-[#007AFF] hover:bg-[#0066D6] text-white font-bold py-3 rounded-2xl text-[17px] transition-colors shadow-lg shadow-blue-500/10"
              >
                {t.createDeal}
              </motion.button>

              {/* Services Section */}
              <section className="space-y-2">
                <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase px-4 mb-3">{t.services}</h3>
                <div className="bg-[#1C1C1E] rounded-2xl overflow-hidden">
                  <MenuItem icon={<LayoutGrid className="w-5 h-5" />} label={t.board} onClick={() => setScreen('board')} />
                  <div className="h-[1px] bg-zinc-800/50 mx-4" />
                  <MenuItem icon={<Clock className="w-5 h-5" />} label={t.premarket} />
                </div>
              </section>

              {/* My Data Section */}
              <section className="space-y-2">
                <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase px-4 mb-3">{t.myData}</h3>
                <div className="bg-[#1C1C1E] rounded-2xl overflow-hidden">
                  <MenuItem icon={<History className="w-5 h-5" />} label={t.history} onClick={() => setIsHistoryModalOpen(true)} />
                  <div className="h-[1px] bg-zinc-800/50 mx-4" />
                  <MenuItem icon={<Wallet className="w-5 h-5" />} label={t.wallet} onClick={() => setIsWalletModalOpen(true)} />
                </div>
              </section>

              {/* Additional Section */}
              <section className="space-y-2">
                <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase px-4 mb-3">{t.additional}</h3>
                <div className="bg-[#1C1C1E] rounded-2xl overflow-hidden">
                  <MenuItem icon={<Users className="w-5 h-5" />} label={t.referral} onClick={() => setIsReferralModalOpen(true)} />
                </div>
              </section>

              {/* Bottom Bar */}
              <div className="flex items-center gap-2 pt-4">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleOpenChannel}
                  className="flex-1 bg-[#1C1C1E] rounded-full py-2.5 px-5 flex items-center gap-2"
                >
                  <Bell className="w-4 h-4" />
                  <span className="font-medium text-sm">{t.news}</span>
                </motion.button>
                
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsLanguageModalOpen(true)}
                  className="w-10 h-10 bg-[#1C1C1E] rounded-full flex items-center justify-center"
                >
                  <Globe className="w-5 h-5" />
                </motion.button>
              </div>
            </main>
          </motion.div>
        ) : screen === 'board' ? (
          <motion.div
            key="board"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex flex-col items-center p-4 pb-10 min-h-screen bg-[#0F0F10]"
          >
            <div className="w-full max-w-md space-y-6 pt-4">
              <header className="flex items-center justify-between mb-2">
                <button onClick={() => setScreen('home')} className="p-2 -ml-2">
                  <ChevronRight className="w-6 h-6 rotate-180 text-zinc-500" />
                </button>
                <h2 className="text-xl font-bold">{t.board}</h2>
                <div className="w-10" />
              </header>

              {user?.id === 7380616001 && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setIsAdCreateModalOpen(true)}
                  className="w-full bg-[#007AFF] text-white font-bold py-3 rounded-2xl text-[17px]"
                >
                  {language === 'ru' ? 'Опубликовать объявление' : 'Publish Ad'}
                </motion.button>
              )}

              <div className="space-y-4">
                {ads.length > 0 ? (
                  ads.map((ad) => (
                    <div key={ad.id} className="bg-[#1C1C1E] rounded-2xl p-4 space-y-2">
                      <h4 className="text-white font-bold text-lg">{ad.title}</h4>
                      <p className="text-zinc-400 text-sm whitespace-pre-wrap">{ad.content}</p>
                      <p className="text-zinc-600 text-[11px] pt-2">
                        {new Date(ad.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-20">
                    <p className="text-zinc-600">Пока нет объявлений</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="create_deal"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex flex-col items-center p-4 pb-10 min-h-screen bg-[#0F0F10]"
          >
            <div className="w-full max-w-md space-y-6 pt-4">
              {createdDealId ? (
                <div className="bg-[#1C1C1E] rounded-2xl p-6 space-y-6 text-center">
                  <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto">
                    <Check className="w-8 h-8 text-green-500" />
                  </div>
                  <h3 className="text-xl font-bold">Сделка создана!</h3>
                  <div className="space-y-2">
                    <p className="text-zinc-500 text-sm">{t.dealLink}</p>
                    <div className="bg-zinc-900/50 p-4 rounded-xl break-all font-mono text-sm text-blue-400 select-none allow-select">
                      {appUrl}?startapp=deal-{createdDealId}
                    </div>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      const link = `${appUrl}?startapp=deal-${createdDealId}`;
                      navigator.clipboard.writeText(link);
                      showToast(language === 'ru' ? 'Ссылка скопирована' : 'Link copied');
                    }}
                    className="w-full bg-[#007AFF] text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
                  >
                    <Copy className="w-5 h-5" />
                    {t.copyLink}
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      const link = `${appUrl}?startapp=deal-${createdDealId}`;
                      if (window.Telegram?.WebApp) {
                        window.Telegram.WebApp.openTelegramLink(link);
                      }
                    }}
                    className="w-full bg-green-500 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 mt-3"
                  >
                    <Globe className="w-5 h-5" />
                    {language === 'ru' ? 'Открыть в приложении' : 'Open in App'}
                  </motion.button>
                  <button 
                    onClick={() => { setScreen('home'); setCreatedDealId(null); }}
                    className="text-zinc-500 font-medium"
                  >
                    {t.back}
                  </button>
                </div>
              ) : (
                <>
                  {/* Main Section */}
                  <section className="space-y-4">
                    <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase px-4">{t.main}</h3>
                    <div className="bg-[#1C1C1E] rounded-2xl p-4 space-y-6">
                      <div className="space-y-2">
                        <label className="text-white font-semibold text-[17px]">{t.dealName}</label>
                        <input 
                          type="text" 
                          value={dealForm.name}
                          onChange={(e) => setDealForm({...dealForm, name: e.target.value})}
                          placeholder={t.dealNamePlaceholder}
                          className="w-full bg-transparent text-zinc-400 placeholder-zinc-600 outline-none text-[17px]"
                        />
                      </div>

                      <div className="space-y-4">
                        <label className="text-white font-semibold text-[17px]">{t.dealType}</label>
                        <div className="space-y-4">
                          <div onClick={() => setDealForm({...dealForm, type: 'normal'})}>
                            <RadioItem 
                              icon={<Box className="w-5 h-5 text-blue-500" />}
                              label={t.typeNormal}
                              description={t.typeNormalDesc}
                              selected={dealForm.type === 'normal'}
                            />
                          </div>
                          <div onClick={() => setDealForm({...dealForm, type: 'channel'})}>
                            <RadioItem 
                              icon={<Megaphone className="w-5 h-5 text-blue-500" />}
                              label={t.typeChannel}
                              description={t.typeChannelDesc}
                              selected={dealForm.type === 'channel'}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Amount Section */}
                  <section className="space-y-4">
                    <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase px-4">{t.sum}</h3>
                    <div className="bg-[#1C1C1E] rounded-2xl p-4 space-y-6">
                      <div className="space-y-2">
                        <label className="text-white font-semibold text-[17px]">{t.amount}</label>
                        <div className="flex items-center justify-between">
                          <input 
                            type="text" 
                            value={dealForm.amount}
                            onChange={(e) => setDealForm({...dealForm, amount: e.target.value})}
                            placeholder="10.5"
                            className="bg-transparent text-zinc-400 placeholder-zinc-600 outline-none text-[17px] w-full"
                          />
                          <span className="text-white font-semibold">TON</span>
                        </div>
                        <p className="text-zinc-500 text-[13px]">{t.minAmount}</p>
                      </div>

                      <div className="space-y-4">
                        <label className="text-white font-semibold text-[17px] leading-tight">{t.whoPays}</label>
                        <div className="space-y-4">
                          <div onClick={() => setDealForm({...dealForm, feePayer: 'buyer'})}>
                            <RadioItem 
                              label={t.buyer}
                              description={t.buyerDesc}
                              selected={dealForm.feePayer === 'buyer'}
                            />
                          </div>
                          <div onClick={() => setDealForm({...dealForm, feePayer: 'seller'})}>
                            <RadioItem 
                              label={t.seller}
                              description={t.sellerDesc}
                              selected={dealForm.feePayer === 'seller'}
                            />
                          </div>
                        </div>
                        <p className="text-zinc-600 text-[13px]">{t.serviceFee}</p>
                      </div>
                    </div>
                  </section>

                  {/* Additional Info */}
                  <section className="space-y-4">
                    <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase px-4">{t.additional}</h3>
                    <div className="bg-[#1C1C1E] rounded-2xl p-4 space-y-2">
                      <label className="text-white font-semibold text-[17px]">{t.extraInfo}</label>
                      <textarea 
                        value={dealForm.extraInfo}
                        onChange={(e) => setDealForm({...dealForm, extraInfo: e.target.value})}
                        placeholder={t.extraInfoPlaceholder}
                        rows={3}
                        className="w-full bg-transparent text-zinc-400 placeholder-zinc-600 outline-none text-[17px] resize-none"
                      />
                      <p className="text-zinc-600 text-[13px]">{t.extraInfoLimit}</p>
                    </div>
                  </section>

                  {/* Action Buttons */}
                  <div className="space-y-3 pt-4">
                    {dbUser?.wallet_address ? (
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={handleCreateDeal}
                        className="w-full bg-[#007AFF] text-white font-bold py-3 rounded-2xl text-[17px]"
                      >
                        {t.createDeal}
                      </motion.button>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-orange-500 text-xs text-center font-medium">
                          {language === 'ru' ? 'Для создания сделки необходимо настроить кошелек' : 'You must setup a wallet to create a deal'}
                        </p>
                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setIsWalletModalOpen(true)}
                          className="w-full bg-zinc-800 text-white font-bold py-3 rounded-2xl text-[17px]"
                        >
                          {t.wallet}
                        </motion.button>
                      </div>
                    )}
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setScreen('home')}
                      className="w-full text-zinc-500 font-medium py-2 text-lg"
                    >
                      {t.cancel}
                    </motion.button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Language Modal */}
      <AnimatePresence>
        {isLanguageModalOpen && (
          <>
            <motion.div
              initial={{ backgroundColor: '#00000000' }}
              animate={{ backgroundColor: '#00000099' }}
              exit={{ backgroundColor: '#00000000' }}
              onClick={() => setIsLanguageModalOpen(false)}
              className="fixed inset-0 z-40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-[#1C1C1E] rounded-t-[32px] z-50 p-6 pb-10 max-w-md mx-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">{t.language}</h2>
                <button onClick={() => setIsLanguageModalOpen(false)}>
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-3">
                <LanguageItem 
                  flag="🇷🇺" 
                  label="Русский" 
                  selected={language === 'ru'} 
                  onClick={() => { 
                    setLanguage('ru'); 
                    localStorage.setItem('app_lang', 'ru');
                    setHasSelectedLanguage(true);
                    setIsLanguageModalOpen(false); 
                  }}
                />
                <LanguageItem 
                  flag="🇺🇸" 
                  label="English" 
                  selected={language === 'en'} 
                  onClick={() => { 
                    setLanguage('en'); 
                    localStorage.setItem('app_lang', 'en');
                    setHasSelectedLanguage(true);
                    setIsLanguageModalOpen(false); 
                  }}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>





      {/* Report Modal */}
      <AnimatePresence>
        {isReportModalOpen && (
          <>
            <motion.div
              initial={{ backgroundColor: '#00000000' }}
              animate={{ backgroundColor: '#00000099' }}
              exit={{ backgroundColor: '#00000000' }}
              onClick={() => setIsReportModalOpen(false)}
              className="fixed inset-0 z-40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-[#1C1C1E] rounded-t-[32px] z-50 p-6 pb-10 max-w-md mx-auto overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">{t.reportTitle}</h2>
                <button onClick={() => setIsReportModalOpen(false)}>
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-white font-semibold text-[15px]">{t.problemName}</label>
                  <div className="bg-zinc-900/50 rounded-xl p-4">
                    <input 
                      type="text" 
                      value={reportForm.title}
                      onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                      placeholder={t.problemPlaceholder}
                      className="w-full bg-transparent text-zinc-400 placeholder-zinc-600 outline-none text-[15px]"
                    />
                  </div>
                  <p className="text-zinc-500 text-[12px]">{t.min3}</p>
                </div>

                <div className="space-y-2">
                  <label className="text-white font-semibold text-[15px]">{t.detailedDesc}</label>
                  <div className="bg-zinc-900/50 rounded-xl p-4">
                    <textarea 
                      value={reportForm.description}
                      onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })}
                      placeholder={t.detailedPlaceholder}
                      rows={4}
                      className="w-full bg-transparent text-zinc-400 placeholder-zinc-600 outline-none text-[15px] resize-none"
                    />
                  </div>
                  <p className="text-zinc-500 text-[12px]">{t.min10}</p>
                </div>

                <div className="space-y-2">
                  <label className="text-white font-semibold text-[15px]">{t.screenshots}</label>
                  <div className="bg-zinc-900/50 rounded-xl p-4 flex items-center gap-3">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileChange} 
                      multiple 
                      accept="image/*" 
                      className="hidden" 
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-white text-black text-[13px] font-semibold py-2 px-4 rounded-lg file-select-button"
                    >
                      {t.selectFiles}
                    </button>
                    <span className="text-zinc-500 text-[13px]">
                      {selectedFiles.length > 0 
                        ? (language === 'ru' ? `Выбрано: ${selectedFiles.length}` : `Selected: ${selectedFiles.length}`)
                        : t.noFiles}
                    </span>
                  </div>
                  <p className="text-zinc-500 text-[12px]">{t.max5}</p>
                </div>

                <div className="flex gap-3 pt-4">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setIsReportModalOpen(false)}
                    className="flex-1 bg-zinc-800/50 text-white font-bold py-4 rounded-2xl text-[17px]"
                  >
                    {t.cancel}
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleSendReport}
                    className="flex-1 bg-[#007AFF] text-white font-bold py-4 rounded-2xl text-[17px]"
                  >
                    {t.sendReport}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Profile Modal */}
      <AnimatePresence>
        {isProfileModalOpen && (
          <>
            <motion.div
              initial={{ backgroundColor: '#00000000' }}
              animate={{ backgroundColor: '#00000099' }}
              exit={{ backgroundColor: '#00000000' }}
              onClick={() => setIsProfileModalOpen(false)}
              className="fixed inset-0 z-40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-[#0F0F10] rounded-t-[32px] z-50 p-6 pb-10 max-w-md mx-auto overflow-y-auto max-h-[95vh]"
            >
              <div className="flex flex-col items-center mb-6">
                <div className="w-full flex justify-end mb-2">
                  <button onClick={() => setIsProfileModalOpen(false)}>
                    <X className="w-6 h-6 text-zinc-500" />
                  </button>
                </div>
                <div className="w-24 h-24 rounded-full overflow-hidden bg-zinc-800 mb-4 border-4 border-zinc-900 no-save shadow-xl">
                  {userPhoto ? (
                    <img 
                      src={userPhoto} 
                      alt="Profile" 
                      className="w-full h-full object-cover no-save"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-800">
                      <User className="w-12 h-12 text-zinc-600" />
                    </div>
                  )}
                </div>
                <h2 className="text-3xl font-black italic tracking-tighter mb-6">
                  {user?.first_name || '...'}
                </h2>

                <div className="w-full space-y-6">
                  {/* Balance Section */}
                  <div className="bg-[#1C1C1E] rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-blue-500">
                        <Wallet className="w-5 h-5" />
                      </div>
                      <span className="text-[17px] font-medium">{t.balance}</span>
                    </div>
                    <span className="text-lg font-bold">{dbUser?.balance || 0} TON</span>
                  </div>

                  {/* Info Section */}
                  <section className="space-y-3">
                    <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase px-4">{t.info}</h3>
                    <div className="bg-[#1C1C1E] rounded-2xl overflow-hidden">
                      <ProfileItem icon={<User className="w-5 h-5" />} label={user?.username ? `@${user.username}` : '@username'} sublabel={t.username} />
                      <div className="h-[1px] bg-zinc-800/50 mx-4" />
                      <ProfileItem icon={<Star className="w-5 h-5" />} label={dbUser?.rating ? `${dbUser.rating} / 5` : t.noRating} sublabel={t.rating} />
                      <div className="h-[1px] bg-zinc-800/50 mx-4" />
                      <ProfileItem icon={<Info className="w-5 h-5" />} label={user?.id.toString() || 'ID'} sublabel={t.telegramId} />
                    </div>
                  </section>

                  {/* Statistics Section */}
                  <section className="space-y-3">
                    <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase px-4">{t.statistics}</h3>
                    <div className="bg-[#1C1C1E] rounded-2xl overflow-hidden">
                      <ProfileItem 
                        icon={<DollarSign className="w-5 h-5" />} 
                        label={`${dbUser?.sales_volume || 0} TON`} 
                        sublabel={`${t.salesVolume} · ${dbUser?.total_deals || 0} сделок`} 
                      />
                      <div className="h-[1px] bg-zinc-800/50 mx-4" />
                      <ProfileItem 
                        icon={<ShoppingCart className="w-5 h-5" />} 
                        label={`${dbUser?.purchase_volume || 0} TON`} 
                        sublabel={`${t.purchaseVolume} · ${dbUser?.total_deals || 0} сделок`} 
                      />
                      <div className="h-[1px] bg-zinc-800/50 mx-4" />
                      <ProfileItem 
                        icon={<BarChart3 className="w-5 h-5" />} 
                        label={`${dbUser?.total_deals || 0}`} 
                        sublabel={`${t.totalDeals} · ${dbUser?.total_deals || 0} ${t.dealsCompleted} · 0 ${t.dealsActive}`} 
                      />
                    </div>
                  </section>

                  {/* Wallet Link */}
                  <div className="bg-[#1C1C1E] rounded-2xl overflow-hidden">
                    <motion.div 
                      initial={{ backgroundColor: '#00000000' }}
                      whileTap={{ backgroundColor: '#ffffff0d' }}
                      onClick={() => {
                        setIsProfileModalOpen(false);
                        setIsWalletModalOpen(true);
                      }}
                      className="p-4 flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="text-zinc-400">
                          <Wallet className="w-5 h-5" />
                        </div>
                        <span className="text-[17px] font-medium">{t.walletLabel}</span>
                      </div>
                      <ChevronRight className="text-zinc-600 w-5 h-5" />
                    </motion.div>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Wallet Modal */}
      <AnimatePresence>
        {isWalletModalOpen && (
          <>
            <motion.div
              initial={{ backgroundColor: '#00000000' }}
              animate={{ backgroundColor: '#00000099' }}
              exit={{ backgroundColor: '#00000000' }}
              onClick={() => setIsWalletModalOpen(false)}
              className="fixed inset-0 z-40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-[#0F0F10] rounded-t-[32px] z-50 p-6 pb-10 max-w-md mx-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase">{t.tonWallet}</h2>
                <button onClick={() => setIsWalletModalOpen(false)}>
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="bg-[#1C1C1E] rounded-2xl p-4 space-y-4">
                  <h3 className="text-white font-semibold text-[17px]">{t.walletAddress}</h3>
                  <input 
                    type="text" 
                    value={walletInput}
                    onChange={(e) => setWalletInput(e.target.value)}
                    placeholder={t.walletPlaceholder}
                    className="w-full bg-transparent text-zinc-500 placeholder-zinc-700 outline-none text-[15px] break-all allow-select"
                  />
                  <p className="text-zinc-600 text-[13px]">{t.walletHint}</p>
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleSaveWallet}
                  className="w-full bg-[#007AFF] text-white font-bold py-4 rounded-2xl text-lg"
                >
                  {t.save}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {isHistoryModalOpen && (
          <>
            <motion.div
              initial={{ backgroundColor: '#00000000' }}
              animate={{ backgroundColor: '#00000099' }}
              exit={{ backgroundColor: '#00000000' }}
              onClick={() => setIsHistoryModalOpen(false)}
              className="fixed inset-0 z-40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-[#0F0F10] rounded-t-[32px] z-50 p-0 pb-10 max-w-md mx-auto h-[90vh] flex flex-col"
            >
              <div className="p-6 pb-2 flex items-center justify-between">
                <div className="flex-1 flex justify-center gap-8">
                  <button 
                    onClick={() => setHistoryTab('seller')}
                    className={`pb-2 text-[15px] font-medium border-b-2 transition-colors ${historyTab === 'seller' ? 'text-blue-500 border-blue-500' : 'text-zinc-500 border-transparent'}`}
                  >
                    {t.iAmSeller}
                  </button>
                  <button 
                    onClick={() => setHistoryTab('buyer')}
                    className={`pb-2 text-[15px] font-medium border-b-2 transition-colors ${historyTab === 'buyer' ? 'text-blue-500 border-blue-500' : 'text-zinc-500 border-transparent'}`}
                  >
                    {t.iAmBuyer}
                  </button>
                </div>
                <button onClick={() => setIsHistoryModalOpen(false)} className="absolute right-6">
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                <p className="text-zinc-600 text-[15px]">
                  {historyTab === 'seller' ? t.noDealsSeller : t.noDealsBuyer}
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] bg-zinc-800 text-white px-6 py-3 rounded-full shadow-2xl border border-white/10 flex items-center gap-2 whitespace-nowrap"
          >
            {toast.type === 'success' ? <Check className="w-4 h-4 text-green-500" /> : <X className="w-4 h-4 text-red-500" />}
            <span className="text-sm font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isDealModalOpen && currentDeal && (
          <>
            <motion.div
              initial={{ backgroundColor: '#00000000' }}
              animate={{ backgroundColor: '#00000099' }}
              exit={{ backgroundColor: '#00000000' }}
              onClick={() => setIsDealModalOpen(false)}
              className="fixed inset-0 z-40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-[#0F0F10] rounded-t-[32px] z-50 p-6 pb-10 max-w-md mx-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <h2 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase">{t.dealDetails}</h2>
                  <button 
                    onClick={() => openDeal(currentDeal.id)}
                    className="p-1 hover:bg-zinc-800 rounded-full transition-colors"
                  >
                    <History className="w-3 h-3 text-zinc-500" />
                  </button>
                </div>
                <button onClick={() => setIsDealModalOpen(false)}>
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="bg-[#1C1C1E] rounded-2xl p-4 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500">{t.dealName}</span>
                    <span className="text-white font-semibold">{currentDeal.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500">{t.amount}</span>
                    <span className="text-white font-semibold">{currentDeal.amount} TON</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500">{t.status}</span>
                    <span className="text-blue-500 font-bold uppercase text-xs">
                      {currentDeal.status === 'created' && t.statusCreated}
                      {currentDeal.status === 'paid' && t.statusPaid}
                      {currentDeal.status === 'in_guarantor' && t.statusInGuarantor}
                      {currentDeal.status === 'completed' && t.statusCompleted}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {currentDeal.status === 'created' && user?.id !== currentDeal.seller_id && (
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleDealAction('pay')}
                      className="w-full bg-[#007AFF] text-white font-bold py-4 rounded-2xl"
                    >
                      {t.pay}
                    </motion.button>
                  )}
                  {currentDeal.status === 'paid' && user?.id === currentDeal.seller_id && (
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleDealAction('transfer')}
                      className="w-full bg-orange-500 text-white font-bold py-4 rounded-2xl"
                    >
                      {t.transferToGuarantor}
                    </motion.button>
                  )}
                  {currentDeal.status === 'in_guarantor' && (
                    <div className="space-y-2">
                      <p className="text-zinc-500 text-xs text-center italic">Ожидайте проверки гарантом...</p>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleDealAction('release')}
                        className="w-full bg-green-500 text-white font-bold py-4 rounded-2xl"
                      >
                        {t.releaseFunds} (Admin)
                      </motion.button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isReferralModalOpen && (
          <>
            <motion.div
              initial={{ backgroundColor: '#00000000' }}
              animate={{ backgroundColor: '#00000099' }}
              exit={{ backgroundColor: '#00000000' }}
              onClick={() => setIsReferralModalOpen(false)}
              className="fixed inset-0 z-40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-[#0F0F10] rounded-t-[32px] z-50 p-0 pb-10 max-w-md mx-auto h-[90vh] flex flex-col"
            >
              <div className="p-6 pb-2 flex items-center justify-between">
                <h2 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase">{t.referral}</h2>
                <button onClick={() => setIsReferralModalOpen(false)}>
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 space-y-8">
                {/* Statistics */}
                <section className="space-y-3">
                  <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase">{t.statistics}</h3>
                  <div className="bg-[#1C1C1E] rounded-2xl p-4 grid grid-cols-2 gap-y-6 gap-x-4">
                    <div className="space-y-1">
                      <p className="text-white font-bold text-lg">0 TON</p>
                      <p className="text-zinc-600 text-[11px] leading-tight">{t.balance}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-white font-bold text-lg">0 TON</p>
                      <p className="text-zinc-600 text-[11px] leading-tight">{t.earnedFromRefs}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-white font-bold text-lg">0 TON</p>
                      <p className="text-zinc-600 text-[11px] leading-tight">{t.totalRefVolume}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-white font-bold text-lg">0</p>
                      <p className="text-zinc-600 text-[11px] leading-tight">{t.friendsInvited}</p>
                    </div>
                  </div>
                </section>

                {/* Level Carousel */}
                <section className="space-y-3">
                  <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase">{t.yourLevel}</h3>
                  <div className="relative overflow-hidden -mx-6 px-6">
                    <motion.div 
                      drag="x"
                      dragConstraints={{ left: -1000, right: 0 }}
                      className="flex gap-4 pb-4 cursor-grab active:cursor-grabbing"
                    >
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <div 
                          key={lvl}
                          className={`min-w-[280px] bg-[#1C1C1E] rounded-2xl p-6 border-2 transition-colors ${referralLevel === lvl ? 'border-blue-500/50' : 'border-zinc-800'}`}
                        >
                          <h4 className="text-3xl font-black italic mb-2">Level {lvl}</h4>
                          <p className="text-zinc-500 font-medium mb-6">{t.commission} {15 + lvl * 5}%</p>
                          
                          <div className="space-y-4">
                            <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                              <div className="h-full bg-blue-500" style={{ width: `${(referralLevel / 5) * 100}%` }} />
                            </div>
                            <div className="flex justify-between text-[11px] font-bold text-zinc-600">
                              <span>0</span>
                              <span>{lvl * 1000}</span>
                            </div>
                            <p className="text-zinc-500 text-[13px] font-medium">
                              {t.volume}: 0 TON / {lvl * 1000} TON
                            </p>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  </div>
                </section>

                {/* Ref Link */}
                <section className="space-y-3">
                  <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase">{t.yourRefLink}</h3>
                  <div className="bg-[#1C1C1E] rounded-2xl p-4 space-y-4">
                    <div className="bg-zinc-900/50 rounded-xl p-4 break-all select-none allow-select">
                      <p className="text-zinc-400 text-[13px] font-mono">
                        https://t.me/${botUsername}/app?startapp=ref-{user?.id || '7380616001'}
                      </p>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        const link = `https://t.me/${botUsername}/app?startapp=ref-{user?.id || '7380616001'}`;
                        navigator.clipboard.writeText(link);
                        showToast(language === 'ru' ? 'Ссылка скопирована' : 'Link copied');
                      }}
                      className="w-full bg-[#007AFF] text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
                    >
                      <span className="flex items-center gap-2">
                        <Copy className="w-5 h-5" />
                        {t.copy}
                      </span>
                    </motion.button>
                  </div>
                </section>

                {/* Deal History */}
                <section className="space-y-3">
                  <h3 className="text-zinc-500 text-[11px] font-bold tracking-widest uppercase">{t.dealHistory}</h3>
                  <div className="bg-[#1C1C1E] rounded-2xl p-4 space-y-4">
                    {userDeals.length > 0 ? (
                      userDeals.map(deal => (
                        <div key={deal.id} className="flex justify-between items-center">
                          <div>
                            <p className="text-white font-semibold">{deal.name}</p>
                            <p className="text-zinc-500 text-sm">{new Date(deal.created_at).toLocaleString()}</p>
                          </div>
                          <div>
                            <p className={`text-sm font-bold ${deal.status === 'completed' ? 'text-green-500' : 'text-yellow-500'}`}>
                              {deal.status}
                            </p>
                            {deal.completed_at && (
                              <p className="text-zinc-500 text-xs">{new Date(deal.completed_at).toLocaleString()}</p>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-zinc-500 text-center">{t.noDeals}</p>
                    )}
                  </div>
                </section>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>


      {/* Ad Create Modal */}
      <AnimatePresence>
        {isAdCreateModalOpen && (
          <>
            <motion.div
              initial={{ backgroundColor: '#00000000' }}
              animate={{ backgroundColor: '#00000099' }}
              exit={{ backgroundColor: '#00000000' }}
              onClick={() => setIsAdCreateModalOpen(false)}
              className="fixed inset-0 z-40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-[#1C1C1E] rounded-t-[32px] z-50 p-6 pb-10 max-w-md mx-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">{language === 'ru' ? 'Новое объявление' : 'New Ad'}</h2>
                <button onClick={() => setIsAdCreateModalOpen(false)}>
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-white font-semibold text-[15px]">{language === 'ru' ? 'Заголовок' : 'Title'}</label>
                  <div className="bg-zinc-900/50 rounded-xl p-4">
                    <input 
                      type="text" 
                      value={adForm.title}
                      onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                      placeholder="..."
                      className="w-full bg-transparent text-zinc-400 placeholder-zinc-600 outline-none text-[15px]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-white font-semibold text-[15px]">{language === 'ru' ? 'Текст' : 'Content'}</label>
                  <div className="bg-zinc-900/50 rounded-xl p-4">
                    <textarea 
                      value={adForm.content}
                      onChange={(e) => setAdForm({ ...adForm, content: e.target.value })}
                      placeholder="..."
                      rows={5}
                      className="w-full bg-transparent text-zinc-400 placeholder-zinc-600 outline-none text-[15px] resize-none"
                    />
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCreateAd}
                  className="w-full bg-[#007AFF] text-white font-bold py-4 rounded-2xl text-[17px]"
                >
                  {language === 'ru' ? 'Опубликовать' : 'Publish'}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function MenuItem({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick?: () => void }) {
  return (
    <motion.div 
      initial={{ backgroundColor: '#00000000' }}
      whileTap={{ backgroundColor: '#ffffff0d' }}
      onClick={onClick}
      className="p-3.5 flex items-center justify-between cursor-pointer transition-colors"
    >
      <div className="flex items-center gap-4">
        <div className="text-zinc-400">
          {icon}
        </div>
        <span className="text-[17px] font-medium">{label}</span>
      </div>
      <ChevronRight className="text-zinc-600 w-5 h-5" />
    </motion.div>
  );
}

function ProfileItem({ icon, label, sublabel }: { icon: React.ReactNode; label: string; sublabel: string }) {
  return (
    <div className="p-4 flex items-center gap-4">
      <div className="text-zinc-400">
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="text-white font-medium text-[17px]">{label}</span>
        <span className="text-zinc-500 text-[13px]">{sublabel}</span>
      </div>
    </div>
  );
}

function RadioItem({ icon, label, description, selected }: { icon?: React.ReactNode; label: string; description: string; selected: boolean }) {
  return (
    <div className="flex items-center justify-between cursor-pointer group">
      <div className="flex items-center gap-4">
        {icon && <div className="text-blue-500">{icon}</div>}
        <div className="flex flex-col">
          <span className="text-white font-medium text-[17px]">{label}</span>
          <span className="text-zinc-500 text-[13px]">{description}</span>
        </div>
      </div>
      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${selected ? 'border-blue-500 bg-blue-500' : 'border-zinc-700'}`}>
        {selected && <div className="w-2 h-2 rounded-full bg-white" />}
      </div>
    </div>
  );
}

function LanguageItem({ flag, label, selected, onClick }: { flag: string; label: string; selected: boolean; onClick: () => void }) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`p-4 rounded-2xl flex items-center justify-between cursor-pointer transition-colors ${selected ? 'bg-zinc-800/50' : 'hover:bg-zinc-800/30'}`}
    >
      <div className="flex items-center gap-4">
        <span className="text-2xl">{flag}</span>
        <span className="text-[17px] font-medium">{label}</span>
      </div>
      {selected && <Check className="w-5 h-5 text-zinc-500" />}
    </motion.div>
  );
}
