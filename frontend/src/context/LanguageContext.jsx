import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export const languages = {
  ru: {
    name: 'Русский',
    app: 'Чаты',
    findUsers: 'Найти людей',
    settings: 'Настройки',
    profile: 'Профиль',
    privacy: 'Приватность',
    contacts: 'Контакты',
    searchChats: 'Поиск чатов',
    newGroup: 'Новая группа/канал',
    noChatsFound: 'Чаты не найдены.',
    selectChat: 'Выберите чат',
    selectChatHint: 'Найдите пользователя, создайте группу/канал или откройте служебный чат ArsMessage.',
    createChat: 'Создать чат',
    group: 'Группа',
    channel: 'Канал',
    groupName: 'Название группы',
    channelName: 'Название канала',
    description: 'Описание',
    optionalDescription: 'Необязательное описание',
    createGroup: 'Создать группу',
    createChannel: 'Создать канал',
    messagePlaceholder: 'Сообщение ArsMessage...',
    archived: 'Архив',
    language: 'Язык'
  },
  en: {
    name: 'English',
    app: 'Chats',
    findUsers: 'Find users',
    settings: 'Settings',
    profile: 'Profile',
    privacy: 'Privacy',
    contacts: 'Contacts',
    searchChats: 'Search chats',
    newGroup: 'New group/channel',
    noChatsFound: 'No chats found.',
    selectChat: 'Select a chat',
    selectChatHint: 'Search for a user, create an empty group/channel, or open the official ArsMessage service chat.',
    createChat: 'Create chat',
    group: 'Group',
    channel: 'Channel',
    groupName: 'Group name',
    channelName: 'Channel name',
    description: 'Description',
    optionalDescription: 'Optional description',
    createGroup: 'Create group',
    createChannel: 'Create channel',
    messagePlaceholder: 'Message ArsMessage...',
    archived: 'Archived',
    language: 'Language'
  },
  uk: {
    name: 'Українська',
    app: 'Чати',
    findUsers: 'Знайти людей',
    settings: 'Налаштування',
    profile: 'Профіль',
    privacy: 'Приватність',
    contacts: 'Контакти',
    searchChats: 'Пошук чатів',
    newGroup: 'Нова група/канал',
    noChatsFound: 'Чати не знайдено.',
    selectChat: 'Оберіть чат',
    selectChatHint: 'Знайдіть користувача, створіть групу/канал або відкрийте службовий чат ArsMessage.',
    createChat: 'Створити чат',
    group: 'Група',
    channel: 'Канал',
    groupName: 'Назва групи',
    channelName: 'Назва каналу',
    description: 'Опис',
    optionalDescription: 'Необов’язковий опис',
    createGroup: 'Створити групу',
    createChannel: 'Створити канал',
    messagePlaceholder: 'Повідомлення ArsMessage...',
    archived: 'Архів',
    language: 'Мова'
  },
  kk: {
    name: 'Қазақша',
    app: 'Чаттар',
    findUsers: 'Адамдарды табу',
    settings: 'Баптаулар',
    profile: 'Профиль',
    privacy: 'Құпиялылық',
    contacts: 'Контактілер',
    searchChats: 'Чат іздеу',
    newGroup: 'Жаңа топ/арна',
    noChatsFound: 'Чаттар табылмады.',
    selectChat: 'Чатты таңдаңыз',
    selectChatHint: 'Пайдаланушыны табыңыз, бос топ/арна жасаңыз немесе ArsMessage қызметтік чатын ашыңыз.',
    createChat: 'Чат жасау',
    group: 'Топ',
    channel: 'Арна',
    groupName: 'Топ атауы',
    channelName: 'Арна атауы',
    description: 'Сипаттама',
    optionalDescription: 'Міндетті емес сипаттама',
    createGroup: 'Топ жасау',
    createChannel: 'Арна жасау',
    messagePlaceholder: 'ArsMessage хабары...',
    archived: 'Архив',
    language: 'Тіл'
  }
};

const LanguageContext = createContext(null);

function initialLanguage() {
  const stored = localStorage.getItem('ars_language');
  return languages[stored] ? stored : 'ru';
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(initialLanguage);

  useEffect(() => {
    const sync = () => setLanguageState(initialLanguage());
    window.addEventListener('ars:language', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('ars:language', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem('ars_language', language);
  }, [language]);

  const value = useMemo(() => ({
    language,
    languages,
    setLanguage: (next) => setLanguageState(languages[next] ? next : 'ru'),
    t: (key) => languages[language]?.[key] || languages.ru[key] || key
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
