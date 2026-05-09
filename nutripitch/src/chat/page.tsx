'use client';

import { useChat } from '@ai-sdk/react';
import { Message } from 'ai'; // On importe le type explicitement

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit } = useChat({
    api: '/api/chat',
  });

  return (
    <div className="flex flex-col w-full max-w-md py-24 mx-auto stretch">
      <h1 className="text-2xl font-bold mb-6 text-center text-emerald-600">⚽ Fuel90 Coach</h1>
      
      <div className="flex-1 overflow-y-auto mb-20 px-4">
        {messages.map((m: Message) => ( // On type 'm' ici
          <div key={m.id} className={`mb-4 flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-2xl ${
              m.role === 'user' 
                ? 'bg-emerald-500 text-white rounded-tr-none' 
                : 'bg-gray-200 text-gray-800 rounded-tl-none'
            }`}>
              <p className="text-sm font-semibold mb-1">
                {m.role === 'user' ? 'Moi' : 'Coach NutriPitch'}
              </p>
              <p className="text-sm">{m.content}</p>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="fixed bottom-0 w-full max-w-md p-4 bg-white border-t">
        <input
          className="w-full p-3 rounded-full border border-gray-300 focus:border-emerald-500 outline-none transition-all"
          value={input}
          placeholder="Qu'est-ce qu'on mange ? 🍗"
          onChange={handleInputChange}
        />
      </form>
    </div>
  );
}