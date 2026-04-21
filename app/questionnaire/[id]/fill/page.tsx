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

interface Questionnaire {
  id: string;
  title: string;
  description: string;
  settings: any;
}

const FillQuestionnairePage = () => {
  const params = useParams<{ id: string }>();
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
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
        setLoading(false);
      });
  }, [id]);

  const handleAnswerChange = (questionId: string, value: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
    // 清除错误
    if (errors[questionId]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[questionId];
        return newErrors;
      });
    }
  };

  const validateAnswers = () => {
    const newErrors: Record<string, string> = {};
    
    questions.forEach(question => {
      if (question.required && !answers[question.id]) {
        newErrors[question.id] = '此问题为必填项';
      }
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateAnswers()) {
      fetch('/api/responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionnaireId: params.id,
          answers,
        }),
      })
        .then(res => res.json())
        .then(() => {
          setSubmitted(true);
        });
    }
  };

  if (loading || !questionnaire) {
    return <div className="p-6">加载中...</div>;
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">提交成功</h2>
          <p className="text-gray-600 mb-6">感谢您的参与！</p>
          <a
            href="/"
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            返回首页
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{questionnaire.title}</h1>
        <p className="text-gray-600 mb-6">{questionnaire.description}</p>
        
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
          {questions.map((question) => (
            <div key={question.id} className="mb-6">
              <div className="flex items-start mb-2">
                <h3 className="font-medium text-gray-900 flex-1">
                  {question.content}
                  {question.required && <span className="text-red-500 ml-1">*</span>}
                </h3>
              </div>
              
              {errors[question.id] && (
                <p className="text-red-500 text-sm mb-2">{errors[question.id]}</p>
              )}
              
              {question.type === 'radio' && (
                <div className="space-y-2">
                  {question.options.map((option, index) => (
                    <div key={index} className="flex items-center">
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        value={option}
                        checked={answers[question.id] === option}
                        onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                        className="mr-2"
                      />
                      <label>{option}</label>
                    </div>
                  ))}
                </div>
              )}
              
              {question.type === 'checkbox' && (
                <div className="space-y-2">
                  {question.options.map((option, index) => (
                    <div key={index} className="flex items-center">
                      <input
                        type="checkbox"
                        value={option}
                        checked={(answers[question.id] || []).includes(option)}
                        onChange={(e) => {
                          const currentAnswers = answers[question.id] || [];
                          if (e.target.checked) {
                            handleAnswerChange(question.id, [...currentAnswers, option]);
                          } else {
                            handleAnswerChange(question.id, currentAnswers.filter(a => a !== option));
                          }
                        }}
                        className="mr-2"
                      />
                      <label>{option}</label>
                    </div>
                  ))}
                </div>
              )}
              
              {question.type === 'text' && (
                <input
                  type="text"
                  value={answers[question.id] || ''}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                  className={`w-full p-2 border rounded-md ${errors[question.id] ? 'border-red-500' : 'border-gray-300'}`}
                  placeholder="请输入答案"
                />
              )}
              
              {question.type === 'rating' && (
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => handleAnswerChange(question.id, star)}
                      className={`text-2xl ${answers[question.id] >= star ? 'text-yellow-400' : 'text-gray-300'}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          
          <button
            type="submit"
            className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition-colors w-full"
          >
            提交问卷
          </button>
        </form>
      </div>
    </div>
  );
};

export default FillQuestionnairePage;
