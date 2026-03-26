import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, 
  MessageCircle,
  Users, 
  Compass, 
  User, 
  Search, 
  Plus, 
  MoreHorizontal, 
  Smile, 
  PlusCircle, 
  ChevronLeft,
  Mic,
  UserPlus,
  Video,
  X,
  Image as ImageIcon
} from 'lucide-react';

// --- Mock Data ---
const INITIAL_CONTACTS = [
  {
    id: '1',
    name: 'reef',
    persona: 'A helpful AI assistant ready to chat.',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=reef',
    lastMessage: 'Hello! How can I help you today?',
    time: '14:30',
    unread: 0,
  },
];

const INITIAL_MESSAGES: Record<string, any[]> = {
  '1': [
    { id: 'm1', senderId: '1', text: 'Hello! How can I help you today?', timestamp: '14:30' },
  ],
};

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState('chats'); // 'chats', 'contacts', 'discover', 'me'
  
  // Data State
  const [currentUser, setCurrentUser] = useState({
    id: 'me',
    name: 'My Profile',
    wechatId: 'wxid_me123',
    persona: 'I am the user of this app.',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix'
  });
  const [contacts, setContacts] = useState(INITIAL_CONTACTS);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  
  // View States
  const [isViewingSelf, setIsViewingSelf] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [isAddingContact, setIsAddingContact] = useState(false);

  // Input States
  const [inputText, setInputText] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newContactPersona, setNewContactPersona] = useState('');
  
  // API Settings State
  const [isViewingSettings, setIsViewingSettings] = useState(false);
  const [isViewingBeautify, setIsViewingBeautify] = useState(false);
  const [customIcons, setCustomIcons] = useState<Record<string, string>>({
    chats: '',
    contacts: '',
    discover: '',
    me: '',
    backIcon: '',
    addIcon: '',
    topBg: '',
    bottomBg: ''
  });
  const [apiConfig, setApiConfig] = useState({
    url: 'https://api.openai.com/v1',
    key: '',
    model: '',
    temperature: 0.7
  });
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [fetchError, setFetchError] = useState('');

  // MiniMax TTS Settings State
  const [minimaxConfig, setMinimaxConfig] = useState({
    enabled: false,
    apiVersion: 'v2A',
    apiKey: '',
    groupId: '',
    model: ''
  });
  const [availableMinimaxModels, setAvailableMinimaxModels] = useState<string[]>([]);
  const [isFetchingMinimax, setIsFetchingMinimax] = useState(false);
  const [minimaxFetchError, setMinimaxFetchError] = useState('');

  // API Presets State
  const [apiPresets, setApiPresets] = useState<{name: string, apiConfig: any, minimaxConfig: any}[]>([]);
  const [newPresetName, setNewPresetName] = useState('');

  const handleSavePreset = () => {
    if (!newPresetName.trim()) return;
    const newPreset = {
      name: newPresetName,
      apiConfig: { ...apiConfig },
      minimaxConfig: { ...minimaxConfig }
    };
    setApiPresets([...apiPresets, newPreset]);
    setNewPresetName('');
  };

  const handleApplyPreset = (preset: any) => {
    setApiConfig(preset.apiConfig);
    setMinimaxConfig(preset.minimaxConfig);
  };
  
  const handleDeletePreset = (index: number) => {
    const newPresets = [...apiPresets];
    newPresets.splice(index, 1);
    setApiPresets(newPresets);
  };

  const handleFetchMinimaxModels = async () => {
    setIsFetchingMinimax(true);
    setMinimaxFetchError('');
    try {
      // Mocking the fetch for now
      await new Promise(resolve => setTimeout(resolve, 800));
      const models = ['speech-01-turbo', 'speech-01'];
      setAvailableMinimaxModels(models);
      if (!minimaxConfig.model) {
        setMinimaxConfig(prev => ({ ...prev, model: models[0] }));
      }
    } catch (error: any) {
      setMinimaxFetchError('拉取模型失败');
    } finally {
      setIsFetchingMinimax(false);
    }
  };

  const handleFetchModels = async () => {
    if (!apiConfig.url || !apiConfig.key) {
      setFetchError('请填写 API URL 和 API 秘钥');
      return;
    }
    setIsFetchingModels(true);
    setFetchError('');
    try {
      const baseUrl = apiConfig.url.replace(/\/$/, '');
      const response = await fetch(`${baseUrl}/models`, {
        headers: {
          'Authorization': `Bearer ${apiConfig.key}`
        }
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      if (data && data.data && Array.isArray(data.data)) {
        const models = data.data.map((m: any) => m.id);
        setAvailableModels(models);
        if (models.length > 0 && !apiConfig.model) {
          setApiConfig({ ...apiConfig, model: models[0] });
        }
      } else {
        throw new Error('返回数据格式不正确');
      }
    } catch (error: any) {
      console.error('Fetch models error:', error);
      setFetchError(error.message || '拉取模型失败，请检查 URL 和秘钥');
    } finally {
      setIsFetchingModels(false);
    }
  };
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeChatContact = contacts.find((c) => c.id === activeChatId);
  const viewingProfileContact = contacts.find((c) => c.id === viewingProfileId);
  const currentMessages = activeChatId ? (messages[activeChatId] || []) : [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  };

  useEffect(() => {
    if (activeChatId) {
      scrollToBottom();
    }
  }, [currentMessages, activeChatId]);

  // --- Handlers ---

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !activeChatId) return;

    const newMessage = {
      id: Date.now().toString(),
      senderId: 'me',
      text: inputText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => ({
      ...prev,
      [activeChatId]: [...(prev[activeChatId] || []), newMessage],
    }));
    setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleUpdateContact = (id: string, field: 'name' | 'persona', value: string) => {
    setContacts(contacts.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const handleAddContact = () => {
    if (!newContactName.trim()) return;
    
    const newContact = {
      id: Date.now().toString(),
      name: newContactName,
      persona: newContactPersona || 'No persona specified.',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(newContactName)}`,
      lastMessage: '',
      time: '',
      unread: 0,
    };

    setContacts([...contacts, newContact]);
    setNewContactName('');
    setNewContactPersona('');
    setIsAddingContact(false);
  };

  const startChatWithProfile = () => {
    if (viewingProfileId) {
      setActiveChatId(viewingProfileId);
      setViewingProfileId(null);
      setActiveTab('chats');
    }
  };

  // --- Render Functions ---

  const topBgStyle = customIcons.topBg ? { backgroundImage: `url(${customIcons.topBg})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {};
  const bottomBgStyle = customIcons.bottomBg ? { backgroundImage: `url(${customIcons.bottomBg})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {};

  const renderBackButton = (onClick: () => void) => (
    <button 
      onClick={onClick}
      className="flex items-center text-black active:opacity-50 px-2 py-2"
    >
      {customIcons.backIcon ? (
        <img src={customIcons.backIcon} alt="back" className="w-7 h-7 object-cover" />
      ) : (
        <ChevronLeft size={28} className="-ml-1" />
      )}
    </button>
  );

  const renderChatsTab = () => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[#ededed] flex items-center justify-between px-4 shrink-0" style={topBgStyle}>
        <h1 className="text-[17px] font-medium">微信</h1>
        <div className="flex space-x-4 text-gray-800 items-center">
          <Search size={22} />
          {customIcons.addIcon ? (
            <img src={customIcons.addIcon} alt="add" className="w-6 h-6 object-cover" />
          ) : (
            <Plus size={24} />
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {contacts.filter(c => messages[c.id] || c.lastMessage).map((contact) => (
          <div 
            key={contact.id}
            onClick={() => setActiveChatId(contact.id)}
            className="flex items-center px-4 py-3 active:bg-[#f5f5f5] transition-colors border-b border-[#f0f0f0] last:border-none"
          >
            <div className="relative shrink-0">
              <img src={contact.avatar} alt={contact.name} className="w-12 h-12 rounded-lg bg-gray-100" />
              {contact.unread > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#ff3b30] text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center border-2 border-white">
                  {contact.unread}
                </span>
              )}
            </div>
            <div className="ml-3 flex-1 min-w-0">
              <div className="flex justify-between items-baseline mb-1">
                <h3 className="text-[16px] font-normal text-black truncate">{contact.name}</h3>
                <span className="text-[12px] text-gray-400 shrink-0 ml-2">{contact.time}</span>
              </div>
              <p className="text-[14px] text-gray-500 truncate">{contact.lastMessage || (messages[contact.id]?.length ? messages[contact.id][messages[contact.id].length - 1].text : '')}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderContactsTab = () => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[#ededed] flex items-center justify-between px-4 shrink-0" style={topBgStyle}>
        <h1 className="text-[17px] font-medium"></h1>
        <button onClick={() => setIsAddingContact(true)} className="text-gray-800 active:opacity-50 flex items-center">
          {customIcons.addIcon ? (
            <img src={customIcons.addIcon} alt="add" className="w-6 h-6 object-cover" />
          ) : (
            <UserPlus size={24} />
          )}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {/* New Friends / Groups / Tags row mocks */}
        <div className="px-4 py-3 flex items-center border-b border-[#f0f0f0] active:bg-[#f5f5f5]">
          <div className="w-10 h-10 bg-[#fa9d3b] rounded-lg flex items-center justify-center text-white shrink-0">
            <UserPlus size={20} />
          </div>
          <span className="ml-3 text-[16px]">New Friends</span>
        </div>
        
        {/* Contact List */}
        <div className="bg-[#f7f7f7] px-4 py-1 text-[12px] text-gray-500 font-medium">All Contacts</div>
        {contacts.map((contact) => (
          <div 
            key={contact.id}
            onClick={() => setViewingProfileId(contact.id)}
            className="flex items-center px-4 py-3 active:bg-[#f5f5f5] transition-colors border-b border-[#f0f0f0] last:border-none"
          >
            <img src={contact.avatar} alt={contact.name} className="w-10 h-10 rounded-lg bg-gray-100 shrink-0" />
            <span className="ml-3 text-[16px] text-black truncate">{contact.name}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderPlaceholderTab = (title: string) => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[#ededed] flex items-center justify-center px-4 shrink-0" style={topBgStyle}>
        <h1 className="text-[17px] font-medium"></h1>
      </div>
      <div className="flex-1 flex items-center justify-center text-gray-400">
        <p>{title} content goes here</p>
      </div>
    </div>
  );

  // --- Overlay Windows ---

  const renderChatRoom = () => {
    if (!activeChatContact) return null;

    return (
      <div className="flex flex-col h-full bg-[#ededed] absolute inset-0 z-20 w-full animate-in slide-in-from-right-full duration-200">
        <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[#ededed] flex items-center justify-between px-2 shrink-0 border-b border-[#d9d9d9]" style={topBgStyle}>
          {renderBackButton(() => setActiveChatId(null))}
          <h2 className="text-[17px] font-medium truncate px-2">{activeChatContact.name}</h2>
          <button className="text-black active:opacity-50 px-2 py-2">
            <MoreHorizontal size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {currentMessages.map((msg) => {
            const isMe = msg.senderId === 'me';
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                {!isMe && (
                  <img 
                    src={activeChatContact.avatar} 
                    alt="Avatar" 
                    className="w-10 h-10 rounded-lg mr-3 shrink-0 bg-white"
                  />
                )}
                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[75%]`}>
                  <div 
                    className={`px-3.5 py-2.5 rounded-lg text-[16px] leading-relaxed break-words shadow-sm ${
                      isMe ? 'bg-[#95ec69] text-black' : 'bg-white text-black'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
                {isMe && (
                  <img 
                    src={currentUser.avatar} 
                    alt="My Avatar" 
                    className="w-10 h-10 rounded-lg ml-3 shrink-0 bg-white"
                  />
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div className="bg-[#f7f7f7] border-t border-[#d9d9d9] px-2 py-2 pb-[env(safe-area-inset-bottom)] shrink-0" style={bottomBgStyle}>
          <div className="flex items-center space-x-2">
            <button className="p-2 text-gray-700 active:opacity-50">
              <Mic size={26} />
            </button>
            <div className="flex-1 bg-white rounded-md border border-[#e5e5e5] min-h-[40px] flex items-center px-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full bg-transparent outline-none text-[16px] py-2"
              />
            </div>
            <button className="p-2 text-gray-700 active:opacity-50">
              <Smile size={26} />
            </button>
            {inputText.trim() ? (
              <button 
                onClick={handleSendMessage}
                className="bg-[#07c160] text-white px-3 py-1.5 rounded text-[14px] font-medium active:bg-[#06ad56]"
              >
                Send
              </button>
            ) : (
              <button className="p-2 text-gray-700 active:opacity-50 flex items-center">
                {customIcons.addIcon ? (
                  <img src={customIcons.addIcon} alt="add" className="w-[26px] h-[26px] object-cover" />
                ) : (
                  <PlusCircle size={26} />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderUserProfile = () => {
    if (!viewingProfileContact) return null;

    return (
      <div className="flex flex-col h-full bg-[#ededed] absolute inset-0 z-20 w-full animate-in slide-in-from-right-full duration-200">
        <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-white flex items-center justify-between px-2 shrink-0" style={topBgStyle}>
          {renderBackButton(() => setViewingProfileId(null))}
          <button className="text-black active:opacity-50 px-2 py-2">
            <MoreHorizontal size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Profile Header */}
          <div className="bg-white px-6 pb-8 pt-2 flex items-start space-x-4">
            <img src={viewingProfileContact.avatar} alt="Avatar" className="w-16 h-16 rounded-lg bg-gray-100" />
            <div className="flex-1">
              <h2 className="text-[22px] font-medium text-black">{viewingProfileContact.name}</h2>
              <p className="text-[14px] text-gray-500 mt-1">WeChat ID: wxid_{viewingProfileContact.id}123</p>
              <p className="text-[14px] text-gray-500">Region: Unknown</p>
            </div>
          </div>

          {/* User Persona Section */}
          <div className="mt-2 bg-white px-6 py-4">
            <h3 className="text-[14px] text-gray-500 mb-2">姓名 (Name)</h3>
            <input 
              type="text"
              value={viewingProfileContact.name}
              onChange={(e) => handleUpdateContact(viewingProfileContact.id, 'name', e.target.value)}
              className="text-[16px] text-black w-full outline-none border-b border-transparent focus:border-gray-300 pb-1 transition-colors"
            />
          </div>
          
          <div className="mt-[1px] bg-white px-6 py-4">
            <h3 className="text-[14px] text-gray-500 mb-2">人设 (Persona)</h3>
            <textarea 
              value={viewingProfileContact.persona}
              onChange={(e) => handleUpdateContact(viewingProfileContact.id, 'persona', e.target.value)}
              className="text-[16px] text-black w-full outline-none resize-none min-h-[80px] border-b border-transparent focus:border-gray-300 transition-colors"
            />
          </div>

          {/* Action Buttons */}
          <div className="mt-2 bg-white flex flex-col">
            <button 
              onClick={startChatWithProfile}
              className="w-full py-4 text-[#576b95] text-[16px] font-medium flex items-center justify-center space-x-2 active:bg-[#f5f5f5] border-b border-[#f0f0f0]"
            >
              <MessageSquare size={20} />
              <span>Messages</span>
            </button>
            <button className="w-full py-4 text-[#576b95] text-[16px] font-medium flex items-center justify-center space-x-2 active:bg-[#f5f5f5]">
              <Video size={20} />
              <span>Video/Voice Call</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderMeTab = () => (
    <div className="flex flex-col h-full bg-[#ededed]">
      <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[#ededed] flex items-center justify-between px-4 shrink-0" style={topBgStyle}>
        <h1 className="text-[17px] font-medium"></h1>
      </div>
      <div className="flex-1 overflow-y-auto">
        {/* Avatar Top Center */}
        <div className="flex flex-col items-center pt-12 pb-8 bg-white">
          <img src={currentUser.avatar} alt="Avatar" className="w-24 h-24 rounded-xl bg-gray-100 shadow-sm" />
        </div>
        
        {/* "自己" Section */}
        <div className="mt-2 bg-white">
          <div 
            onClick={() => setIsViewingSelf(true)}
            className="flex items-center justify-between px-4 py-4 active:bg-[#f5f5f5] transition-colors cursor-pointer"
          >
            <span className="text-[16px] text-black">自己</span>
            <ChevronLeft className="rotate-180 text-gray-400" size={20} />
          </div>
        </div>

        {/* "设置" Section */}
        <div className="mt-2 bg-white">
          <div 
            onClick={() => setIsViewingSettings(true)}
            className="flex items-center justify-between px-4 py-4 active:bg-[#f5f5f5] transition-colors cursor-pointer"
          >
            <span className="text-[16px] text-black">设置</span>
            <ChevronLeft className="rotate-180 text-gray-400" size={20} />
          </div>
        </div>

        {/* "美化" Section */}
        <div className="mt-2 bg-white">
          <div 
            onClick={() => setIsViewingBeautify(true)}
            className="flex items-center justify-between px-4 py-4 active:bg-[#f5f5f5] transition-colors cursor-pointer"
          >
            <span className="text-[16px] text-black">美化</span>
            <ChevronLeft className="rotate-180 text-gray-400" size={20} />
          </div>
        </div>
      </div>
    </div>
  );

  const renderSelfProfile = () => {
    if (!isViewingSelf) return null;

    return (
      <div className="flex flex-col h-full bg-[#ededed] absolute inset-0 z-30 w-full animate-in slide-in-from-right-full duration-200">
        <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-white flex items-center justify-between px-2 shrink-0 border-b border-[#f0f0f0]" style={topBgStyle}>
          {renderBackButton(() => setIsViewingSelf(false))}
          <h2 className="text-[17px] font-medium"></h2>
          <div className="w-10"></div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="mt-2 bg-white px-6 py-4">
            <h3 className="text-[14px] text-gray-500 mb-2">微信昵称</h3>
            <input 
              type="text"
              value={currentUser.name}
              onChange={(e) => setCurrentUser({ ...currentUser, name: e.target.value })}
              className="text-[16px] text-black w-full outline-none border-b border-transparent focus:border-gray-300 pb-1 transition-colors"
            />
          </div>
          
          <div className="mt-[1px] bg-white px-6 py-4">
            <h3 className="text-[14px] text-gray-500 mb-2">微信号</h3>
            <input 
              type="text"
              value={currentUser.wechatId}
              onChange={(e) => setCurrentUser({ ...currentUser, wechatId: e.target.value })}
              className="text-[16px] text-black w-full outline-none border-b border-transparent focus:border-gray-300 pb-1 transition-colors"
            />
          </div>

          <div className="mt-[1px] bg-white px-6 py-4">
            <h3 className="text-[14px] text-gray-500 mb-2">人设</h3>
            <textarea 
              value={currentUser.persona}
              onChange={(e) => setCurrentUser({ ...currentUser, persona: e.target.value })}
              className="text-[16px] text-black w-full outline-none resize-none min-h-[120px] border-b border-transparent focus:border-gray-300 transition-colors"
            />
          </div>
        </div>
      </div>
    );
  };

  const renderSettings = () => {
    if (!isViewingSettings) return null;

    return (
      <div className="flex flex-col h-full bg-[#ededed] absolute inset-0 z-30 w-full animate-in slide-in-from-right-full duration-200">
        <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-white flex items-center justify-between px-2 shrink-0 border-b border-[#f0f0f0]" style={topBgStyle}>
          {renderBackButton(() => setIsViewingSettings(false))}
          <h2 className="text-[17px] font-medium"></h2>
          <div className="w-10"></div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {/* Text Generation API Block */}
          <div className="mb-2 text-[13px] text-gray-500 px-2">API设置</div>
          <div className="bg-white rounded-xl overflow-hidden mb-6 shadow-sm">
            <div className="px-4 py-3 border-b border-[#f0f0f0]">
              <h3 className="text-[14px] text-gray-500 mb-1">API URL</h3>
              <input 
                type="text"
                value={apiConfig.url}
                onChange={(e) => setApiConfig({ ...apiConfig, url: e.target.value })}
                className="text-[16px] text-black w-full outline-none"
                placeholder="https://api.openai.com/v1"
              />
            </div>
            
            <div className="px-4 py-3 border-b border-[#f0f0f0]">
              <h3 className="text-[14px] text-gray-500 mb-1">API 秘钥</h3>
              <input 
                type="password"
                value={apiConfig.key}
                onChange={(e) => setApiConfig({ ...apiConfig, key: e.target.value })}
                className="text-[16px] text-black w-full outline-none"
                placeholder="sk-..."
              />
            </div>

            <div className="px-4 py-3 border-b border-[#f0f0f0] flex flex-col">
              <button 
                onClick={handleFetchModels} 
                disabled={isFetchingModels}
                className="bg-[#07c160] text-white py-2 rounded-md active:bg-[#06ad56] transition-colors disabled:opacity-50 font-medium"
              >
                {isFetchingModels ? '拉取中...' : '拉取模型'}
              </button>
              {fetchError && <p className="text-red-500 text-[12px] mt-2">{fetchError}</p>}
            </div>

            <div className="px-4 py-3 border-b border-[#f0f0f0] flex justify-between items-center">
              <h3 className="text-[14px] text-gray-500">选择模型</h3>
              <select 
                value={apiConfig.model}
                onChange={(e) => setApiConfig({ ...apiConfig, model: e.target.value })}
                className="text-[16px] text-black w-[45%] outline-none bg-transparent text-right"
              >
                {availableModels.length === 0 ? (
                  <option value="">请先拉取模型</option>
                ) : (
                  availableModels.map(m => <option key={m} value={m}>{m}</option>)
                )}
              </select>
            </div>

            <div className="px-4 py-3">
              <div className="flex justify-between mb-1">
                <h3 className="text-[14px] text-gray-500">温度 (Temperature)</h3>
                <span className="text-[14px] text-gray-500">{apiConfig.temperature}</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="2" 
                step="0.1" 
                value={apiConfig.temperature}
                onChange={(e) => setApiConfig({ ...apiConfig, temperature: parseFloat(e.target.value) })}
                className="w-full accent-[#07c160]"
              />
            </div>
          </div>

          {/* MiniMax TTS Block */}
          <div className="mb-2 text-[13px] text-gray-500 px-2">MiniMax 语音合成 (TTS)</div>
          <div className="bg-white rounded-xl overflow-hidden mb-6 shadow-sm">
            <div className="px-4 py-3 border-b border-[#f0f0f0] flex justify-between items-center">
              <span className="text-[16px] text-black">启用 MiniMax 语音合成</span>
              <input 
                type="checkbox" 
                checked={minimaxConfig.enabled} 
                onChange={(e) => setMinimaxConfig({...minimaxConfig, enabled: e.target.checked})} 
                className="w-5 h-5 accent-[#07c160]" 
              />
            </div>
            
            <div className="px-4 py-3 border-b border-[#f0f0f0]">
              <h3 className="text-[14px] text-gray-500 mb-1">API 版本</h3>
              <select 
                value={minimaxConfig.apiVersion} 
                onChange={(e) => setMinimaxConfig({...minimaxConfig, apiVersion: e.target.value})} 
                className="text-[16px] text-black w-full outline-none bg-transparent"
              >
                <option value="v2A">v2A</option>
                <option value="v2">v2</option>
                <option value="v1">v1</option>
              </select>
            </div>
            
            <div className="px-4 py-3 border-b border-[#f0f0f0]">
              <h3 className="text-[14px] text-gray-500 mb-1">MiniMax API Key</h3>
              <input 
                type="password" 
                value={minimaxConfig.apiKey} 
                onChange={(e) => setMinimaxConfig({...minimaxConfig, apiKey: e.target.value})} 
                className="text-[16px] text-black w-full outline-none" 
                placeholder="输入 API Key" 
              />
            </div>
            
            <div className="px-4 py-3 border-b border-[#f0f0f0]">
              <h3 className="text-[14px] text-gray-500 mb-1">Group ID</h3>
              <input 
                type="text" 
                value={minimaxConfig.groupId} 
                onChange={(e) => setMinimaxConfig({...minimaxConfig, groupId: e.target.value})} 
                className="text-[16px] text-black w-full outline-none" 
                placeholder="输入 Group ID" 
              />
            </div>
            
            <div className="px-4 py-3 border-b border-[#f0f0f0] flex flex-col">
               <button 
                 onClick={handleFetchMinimaxModels} 
                 disabled={isFetchingMinimax} 
                 className="bg-[#07c160] text-white py-2 rounded-md active:bg-[#06ad56] transition-colors disabled:opacity-50 font-medium w-full"
               >
                 {isFetchingMinimax ? '拉取中...' : '拉取 TTS 模型'}
               </button>
               {minimaxFetchError && <p className="text-red-500 text-[12px] mt-2">{minimaxFetchError}</p>}
            </div>
            
            <div className="px-4 py-3">
              <h3 className="text-[14px] text-gray-500 mb-1">TTS 模型</h3>
              <select 
                value={minimaxConfig.model} 
                onChange={(e) => setMinimaxConfig({...minimaxConfig, model: e.target.value})} 
                className="text-[16px] text-black w-full outline-none bg-transparent"
              >
                {availableMinimaxModels.length === 0 ? (
                  <option value="">请先拉取模型</option>
                ) : (
                  availableMinimaxModels.map(m => <option key={m} value={m}>{m}</option>)
                )}
              </select>
            </div>
          </div>

          {/* API 配置管理 Block */}
          <div className="mb-2 text-[13px] text-gray-500 px-2">API配置管理</div>
          <div className="bg-white rounded-xl overflow-hidden mb-6 shadow-sm">
            <div className="px-4 py-3 border-b border-[#f0f0f0] flex items-center gap-2">
              <input 
                type="text" 
                value={newPresetName} 
                onChange={(e) => setNewPresetName(e.target.value)} 
                className="text-[16px] text-black flex-1 outline-none bg-gray-50 px-3 py-2 rounded-md" 
                placeholder="输入配置名称" 
              />
              <button 
                onClick={handleSavePreset}
                className="bg-[#07c160] text-white px-4 py-2 rounded-md active:bg-[#06ad56] transition-colors font-medium whitespace-nowrap"
              >
                保存
              </button>
            </div>
            {apiPresets.length > 0 && (
              <div className="px-4 py-2">
                <h3 className="text-[14px] text-gray-500 mb-2">已保存的预设</h3>
                <div className="flex flex-col gap-2">
                  {apiPresets.map((preset, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-md">
                      <div className="flex flex-col flex-1 overflow-hidden mr-2">
                        <span className="text-[15px] text-black truncate">{preset.name}</span>
                        <span className="text-[12px] text-gray-500 truncate">{preset.apiConfig.url || '未设置 URL'}</span>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <button onClick={() => handleApplyPreset(preset)} className="text-[#07c160] text-[14px] active:opacity-50 font-medium">应用</button>
                        <button onClick={() => handleDeletePreset(idx)} className="text-red-500 text-[14px] active:opacity-50 font-medium">删除</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const handleIconUpload = (e: React.ChangeEvent<HTMLInputElement>, tab: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCustomIcons(prev => ({ ...prev, [tab]: event.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const renderIconSetting = (id: string, name: string, IconComponent: any) => {
    const isBase64 = customIcons[id]?.startsWith('data:image');
    
    return (
      <div key={id} className="bg-white px-3 py-3 flex items-center gap-2 border-b border-[#f0f0f0]">
        {/* Icon */}
        <div className="w-8 h-8 shrink-0 bg-gray-100 rounded-md flex items-center justify-center text-black overflow-hidden relative">
          {customIcons[id] ? (
            <img src={customIcons[id]} alt="custom" className="w-full h-full object-cover" />
          ) : (
            <IconComponent size={20} strokeWidth={2} />
          )}
        </div>
        
        {/* Name */}
        <span className="text-[14px] font-medium shrink-0 w-12">{name}</span>
        
        {/* URL Input */}
        <div className="flex-1 relative flex items-center">
          <input 
            type="text" 
            placeholder={isBase64 ? "已使用本地图片" : "输入图片 URL"} 
            value={isBase64 ? '' : customIcons[id]}
            readOnly={isBase64}
            onChange={(e) => setCustomIcons(prev => ({...prev, [id]: e.target.value}))}
            className="w-full bg-gray-50 border border-gray-200 rounded-md pl-2 pr-7 py-1.5 text-[12px] outline-none focus:border-[#07c160] truncate"
          />
          {customIcons[id] && (
            <button 
              onClick={() => setCustomIcons(prev => ({...prev, [id]: ''}))}
              className="absolute right-1.5 text-gray-400 hover:text-gray-600 p-0.5 bg-gray-50 rounded-full"
            >
              <X size={14} />
            </button>
          )}
        </div>
        
        {/* Local Upload (+) */}
        <label className="shrink-0 w-8 h-8 flex items-center justify-center bg-[#f5f5f5] text-gray-600 rounded-md cursor-pointer active:bg-gray-200 transition-colors">
          <Plus size={18} />
          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleIconUpload(e, id)} />
        </label>
      </div>
    );
  };

  const renderBeautify = () => {
    if (!isViewingBeautify) return null;

    return (
      <div className="flex flex-col h-full bg-[#ededed] absolute inset-0 z-30 w-full animate-in slide-in-from-right-full duration-200">
        <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-white flex items-center justify-between px-2 shrink-0 border-b border-[#f0f0f0]" style={topBgStyle}>
          {renderBackButton(() => setIsViewingBeautify(false))}
          <h2 className="text-[17px] font-medium">美化</h2>
          <div className="w-10"></div>
        </div>

        <div className="flex-1 overflow-y-auto pt-2">
          <div className="px-4 py-2 text-[13px] text-gray-500">底部导航栏</div>
          {renderIconSetting('chats', '聊天', MessageSquare)}
          {renderIconSetting('contacts', '联系人', Users)}
          {renderIconSetting('discover', '工具', Compass)}
          {renderIconSetting('me', '我的', User)}

          <div className="px-4 py-2 mt-2 text-[13px] text-gray-500">界面图标</div>
          {renderIconSetting('backIcon', '返回', ChevronLeft)}
          {renderIconSetting('addIcon', '添加', Plus)}

          <div className="px-4 py-2 mt-2 text-[13px] text-gray-500">背景设置</div>
          {renderIconSetting('topBg', '顶部背景', ImageIcon)}
          {renderIconSetting('bottomBg', '底部背景', ImageIcon)}

          <div className="mt-6 px-4 pb-8">
            <button 
              onClick={() => setCustomIcons({ chats: '', contacts: '', discover: '', me: '', backIcon: '', addIcon: '', topBg: '', bottomBg: '' })}
              className="w-full bg-white text-[#ff3b30] font-medium py-3 rounded-lg active:bg-gray-50 transition-colors"
            >
              一键恢复原始
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderAddContact = () => {
    if (!isAddingContact) return null;

    return (
      <div className="flex flex-col h-full bg-[#ededed] absolute inset-0 z-30 w-full animate-in slide-in-from-bottom-full duration-200">
        <div className="h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[#ededed] flex items-center justify-between px-2 shrink-0 border-b border-[#d9d9d9]" style={topBgStyle}>
          <button 
            onClick={() => setIsAddingContact(false)}
            className="text-black active:opacity-50 px-4 py-2 text-[16px]"
          >
            Cancel
          </button>
          <h2 className="text-[17px] font-medium">Add Contact</h2>
          <button 
            onClick={handleAddContact}
            disabled={!newContactName.trim()}
            className={`px-4 py-2 text-[16px] font-medium ${newContactName.trim() ? 'text-[#07c160] active:opacity-50' : 'text-gray-400'}`}
          >
            Save
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="bg-white rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#f0f0f0]">
              <label className="block text-[14px] text-gray-500 mb-1">姓名 (Name)</label>
              <input 
                type="text" 
                value={newContactName}
                onChange={(e) => setNewContactName(e.target.value)}
                placeholder="Enter name..."
                className="w-full outline-none text-[16px] py-1"
                autoFocus
              />
            </div>
            <div className="px-4 py-3">
              <label className="block text-[14px] text-gray-500 mb-1">人设 (Persona)</label>
              <textarea 
                value={newContactPersona}
                onChange={(e) => setNewContactPersona(e.target.value)}
                placeholder="Describe this person's character or role..."
                className="w-full outline-none text-[16px] py-1 resize-none h-24"
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex justify-center items-center h-[100dvh] w-full bg-gray-900 overflow-hidden font-sans">
      {/* Mobile Device Container (2760x1256 aspect ratio -> ~2.197) */}
      <div className="relative w-full h-full sm:w-[386px] sm:h-[848px] max-w-full max-h-full bg-white sm:rounded-[45px] sm:border-[12px] border-black overflow-hidden shadow-2xl flex flex-col">
        
        {/* Status Bar Mock (only visible on desktop wrapper) */}
        <div className="hidden sm:flex h-12 bg-[#ededed] w-full justify-between items-center px-8 text-[14px] font-medium shrink-0 z-10">
          <span>9:41</span>
          {/* Dynamic Island Mock */}
          <div className="absolute left-1/2 top-2 -translate-x-1/2 w-[120px] h-[32px] bg-black rounded-full"></div>
          <div className="flex space-x-1.5 items-center">
            <div className="w-4 h-3 bg-black rounded-sm"></div>
            <div className="w-3 h-3 bg-black rounded-full"></div>
            <div className="w-6 h-3 border border-black rounded-sm relative">
              <div className="absolute inset-0.5 bg-black rounded-[1px]"></div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="relative flex-1 overflow-hidden bg-white">
          {/* Base Tabs */}
          <div className="absolute inset-0 flex flex-col">
            <div className="flex-1 overflow-hidden relative">
              {activeTab === 'chats' && renderChatsTab()}
              {activeTab === 'contacts' && renderContactsTab()}
              {activeTab === 'discover' && renderPlaceholderTab('Discover')}
              {activeTab === 'me' && renderMeTab()}
            </div>

            {/* Bottom Navigation */}
            <div className="h-[calc(56px+env(safe-area-inset-bottom))] bg-[#f7f7f7] border-t border-[#d9d9d9] flex justify-around items-start pt-2 shrink-0 pb-[env(safe-area-inset-bottom)]">
              <button 
                onClick={() => setActiveTab('chats')}
                className={`flex flex-col items-center justify-center w-full ${activeTab === 'chats' ? 'text-[#07c160]' : 'text-gray-900'}`}
              >
                <div className="relative flex items-center justify-center w-7 h-7">
                  {customIcons.chats ? (
                    <img src={customIcons.chats} alt="chats" className="w-full h-full object-contain" />
                  ) : (
                    <MessageSquare size={26} fill={activeTab === 'chats' ? 'currentColor' : 'none'} strokeWidth={activeTab === 'chats' ? 0 : 2} />
                  )}
                  <span className="absolute -top-1.5 -right-2 bg-[#ff3b30] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-[#f7f7f7]">
                    7
                  </span>
                </div>
                <span className="text-[10px] mt-1 font-medium">聊天</span>
              </button>
              <button 
                onClick={() => setActiveTab('contacts')}
                className={`flex flex-col items-center justify-center w-full ${activeTab === 'contacts' ? 'text-[#07c160]' : 'text-gray-900'}`}
              >
                <div className="relative flex items-center justify-center w-7 h-7">
                  {customIcons.contacts ? (
                    <img src={customIcons.contacts} alt="contacts" className="w-full h-full object-contain" />
                  ) : (
                    <Users size={26} fill={activeTab === 'contacts' ? 'currentColor' : 'none'} strokeWidth={activeTab === 'contacts' ? 0 : 2} />
                  )}
                </div>
                <span className="text-[10px] mt-1 font-medium">联系人</span>
              </button>
              <button 
                onClick={() => setActiveTab('discover')}
                className={`flex flex-col items-center justify-center w-full ${activeTab === 'discover' ? 'text-[#07c160]' : 'text-gray-900'}`}
              >
                <div className="relative flex items-center justify-center w-7 h-7">
                  {customIcons.discover ? (
                    <img src={customIcons.discover} alt="discover" className="w-full h-full object-contain" />
                  ) : (
                    <Compass size={26} fill={activeTab === 'discover' ? 'currentColor' : 'none'} strokeWidth={activeTab === 'discover' ? 0 : 2} />
                  )}
                </div>
                <span className="text-[10px] mt-1 font-medium">工具</span>
              </button>
              <button 
                onClick={() => setActiveTab('me')}
                className={`flex flex-col items-center justify-center w-full ${activeTab === 'me' ? 'text-[#07c160]' : 'text-gray-900'}`}
              >
                <div className="relative flex items-center justify-center w-7 h-7">
                  {customIcons.me ? (
                    <img src={customIcons.me} alt="me" className="w-full h-full object-contain" />
                  ) : (
                    <User size={26} fill={activeTab === 'me' ? 'currentColor' : 'none'} strokeWidth={activeTab === 'me' ? 0 : 2} />
                  )}
                </div>
                <span className="text-[10px] mt-1 font-medium">我的</span>
              </button>
            </div>
          </div>

          {/* Overlays */}
          {renderChatRoom()}
          {renderUserProfile()}
          {renderSelfProfile()}
          {renderSettings()}
          {renderBeautify()}
          {renderAddContact()}
        </div>

      </div>
    </div>
  );
}


