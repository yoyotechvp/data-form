'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

interface Question {
  id: string;
  type: string;
  content: string;
  options: string[];
  required: boolean;
  position: number;
  conditions: any;
}

interface Response {
  id: string;
  questionnaireId: string;
  answers: Record<string, any>;
  respondentIp: string;
  submittedAt: number;
}

interface Questionnaire {
  id: string;
  title: string;
  description: string;
  settings: any;
}

const StatsQuestionnairePage = () => {
  const params = useParams<{ id: string }>();
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [responses, setResponses] = useState<Response[]>([]);
  const [loading, setLoading] = useState(true);
  const id = params.id;

  useEffect(() => {
    // 加载问卷信息
    fetch(`/api/questionnaires?id=${id}`)
      .then(res => res.json())
      .then(data => {
        setQuestionnaire(data);
      });

    // 加载问题列表
    fetch(`/api/questions?questionnaireId=${id}`)
      .then(res => res.json())
      .then(data => {
        setQuestions(data);
      });

    // 加载响应数据
    fetch(`/api/responses?questionnaireId=${id}`)
      .then(res => res.json())
      .then(data => {
        setResponses(data);
        setLoading(false);
      });
  }, [id]);

  const exportToCSV = () => {
    if (questions.length === 0 || responses.length === 0) return;

    const headers = questions.map(q => q.content);
    const rows = responses.map(response => {
      return questions.map(q => {
        const answer = response.answers[q.id];
        if (Array.isArray(answer)) {
          return `"${answer.join(', ')}"`;
        }
        return `"${answer || ''}"`;
      });
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `问卷-${questionnaire?.title}-数据.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToJSON = () => {
    const data = {
      questionnaire,
      questions,
      responses,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `问卷-${questionnaire?.title}-数据.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getQuestionStats = (question: Question) => {
    const answers = responses.map(r => r.answers[question.id]).filter(Boolean);
    
    if (question.type === 'radio' || question.type === 'checkbox') {
      const counts: Record<string, number> = {};
      question.options.forEach(option => {
        counts[option] = 0;
      });
      
      answers.forEach(answer => {
        if (Array.isArray(answer)) {
          answer.forEach(item => {
            counts[item] = (counts[item] || 0) + 1;
          });
        } else {
          counts[answer] = (counts[answer] || 0) + 1;
        }
      });
      
      return counts;
    }
    
    if (question.type === 'rating') {
      const sum = answers.reduce((acc, val) => acc + (val as number), 0);
      const avg = answers.length > 0 ? sum / answers.length : 0;
      return { average: avg.toFixed(1), count: answers.length };
    }
    
    return { count: answers.length };
  };

  if (loading || !questionnaire) {
    return <div className="p-6">加载中...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">问卷统计</h1>
          <div className="flex gap-2">
            <button
              onClick={exportToCSV}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              导出CSV
            </button>
            <button
              onClick={exportToJSON}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              导出JSON
            </button>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">{questionnaire.title}</h2>
          <p className="text-gray-600 mb-4">{questionnaire.description}</p>
          <p className="text-gray-600">总答卷数: {responses.length}</p>
        </div>
        
        <div className="space-y-6">
          {questions.map((question) => {
            const stats = getQuestionStats(question);
            return (
              <div key={question.id} className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="font-medium text-gray-900 mb-4">{question.content}</h3>
                
                {['radio', 'checkbox'].includes(question.type) && (
                  <div className="space-y-2">
                    {Object.entries(stats as Record<string, number>).map(([option, count]) => (
                      <div key={option} className="flex items-center">
                        <span className="w-1/3">{option}</span>
                        <div className="flex-1 bg-gray-200 rounded-full h-2.5">
                          <div 
                            className="bg-blue-600 h-2.5 rounded-full" 
                            style={{ width: `${(count / responses.length) * 100}%` }}
                          ></div>
                        </div>
                        <span className="w-12 text-right ml-2">{count} ({((count / responses.length) * 100).toFixed(1)}%)</span>
                      </div>
                    ))}
                  </div>
                )}
                
                {question.type === 'rating' && (
                  <div className="text-center py-4">
                    <p className="text-3xl font-bold text-blue-600">{(stats as any).average}</p>
                    <p className="text-gray-600">平均分 (基于 {(stats as any).count} 个回答)</p>
                  </div>
                )}
                
                {question.type === 'text' && (
                  <div className="text-center py-4">
                    <p className="text-gray-600">共 {responses.length} 个回答</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StatsQuestionnairePage;
