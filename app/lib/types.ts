export type Provider = {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
};

export type Message = {
  role: 'user' | 'assistant';
  content: string;
};

export type Chat = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

export type ThemeMode = 'system' | 'light' | 'dark';

export type SettingsTab = 'geral' | 'provedores' | 'sobre';
