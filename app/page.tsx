'use client';

import { useState, useEffect } from 'react';

interface Questionnaire {
  id: string;
  title: string;
  description: string;
  settings: any;
  createdAt: number;
  updatedAt: number;
}

export default function Home() {
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/questionnaires')
      .then(res => res.json())
      .then(data => {
        setQuestionnaires(data);
        setLoading(false);
      });
  }, []);

  const handleCreateQuestionnaire = () => {
    const title = prompt('请输入问卷标题');
    if (title) {
      fetch('/api/questionnaires', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description: '',
          settings: {
            anonymous: true,
            limitOnce: false,
          },
        }),
      })
        .then(res => res.json())
        .then(data => {
          setQuestionnaires(prev => [...prev, data]);
        });
    }
  };

  if (loading) {
    return <div className="p-6">加载中...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">问卷管理</h1>
          <button
            onClick={handleCreateQuestionnaire}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            创建问卷
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {questionnaires.map((questionnaire) => (
            <div key={questionnaire.id} className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">{questionnaire.title}</h2>
              <p className="text-gray-600 mb-4">{questionnaire.description || '无描述'}</p>
              <div className="flex gap-2">
                <a
                  href={`/questionnaire/${questionnaire.id}/edit`}
                  className="flex-1 bg-gray-100 text-gray-800 px-3 py-2 rounded-md text-center hover:bg-gray-200 transition-colors"
                >
                  编辑
                </a>
                <a
                  href={`/questionnaire/${questionnaire.id}/fill`}
                  className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-center hover:bg-blue-700 transition-colors"
                >
                  填写
                </a>
                <a
                  href={`/questionnaire/${questionnaire.id}/stats`}
                  className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md text-center hover:bg-green-700 transition-colors"
                >
                  统计
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
