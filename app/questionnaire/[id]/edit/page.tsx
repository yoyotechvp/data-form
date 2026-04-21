'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { DndContext, useSensor, useSensors, PointerSensor, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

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

interface SortableQuestionProps {
  question: Question;
  onUpdate: (id: string, updates: Partial<Question>) => void;
  onDelete: (id: string) => void;
}

const SortableQuestion = ({ question, onUpdate, onDelete }: SortableQuestionProps) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: question.id,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const getQuestionTypeName = (type: string) => {
    const types = {
      radio: '单选',
      checkbox: '多选',
      text: '填空',
      rating: '评分',
    };
    return types[type as keyof typeof types] || type;
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-white p-4 rounded-lg shadow-sm mb-4 border border-gray-200">
      <div className="flex items-center mb-2">
        <div {...attributes} {...listeners} className="cursor-move mr-2 text-gray-400">
          ≡
        </div>
        <h3 className="flex-1 font-medium">{question.content}</h3>
        <span className="text-sm text-gray-500 mr-2">{getQuestionTypeName(question.type)}</span>
        <button
          onClick={() => onDelete(question.id)}
          className="text-red-500 hover:text-red-700"
        >
          删除
        </button>
      </div>
      
      <div className="mt-2">
        <input
          type="text"
          value={question.content}
          onChange={(e) => onUpdate(question.id, { content: e.target.value })}
          className="w-full p-2 border border-gray-300 rounded-md mb-2"
        />
        
        {['radio', 'checkbox'].includes(question.type) && (
          <div className="mb-2">
            {(question.options || []).map((option, index) => (
              <div key={index} className="flex items-center mb-1">
                <input
                  type="text"
                  value={option}
                  onChange={(e) => {
                    const newOptions = [...(question.options || [])];
                    newOptions[index] = e.target.value;
                    onUpdate(question.id, { options: newOptions });
                  }}
                  className="flex-1 p-1 border border-gray-300 rounded-md mr-2"
                />
                <button
                  onClick={() => {
                    const newOptions = (question.options || []).filter((_, i) => i !== index);
                    onUpdate(question.id, { options: newOptions });
                  }}
                  className="text-red-500 hover:text-red-700"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              onClick={() => {
                onUpdate(question.id, { options: [...(question.options || []), `选项${(question.options || []).length + 1}`] });
              }}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              添加选项
            </button>
          </div>
        )}
        
        <div className="flex items-center mt-2">
          <input
            type="checkbox"
            checked={question.required}
            onChange={(e) => onUpdate(question.id, { required: e.target.checked })}
            className="mr-2"
          />
          <label>必填</label>
        </div>
      </div>
    </div>
  );
};

const EditQuestionnairePage = () => {
  const params = useParams<{ id: string }>();
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const id = params.id;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    let mounted = true;

    // 加载问卷信息
    fetch(`/api/questionnaires?id=${id}`)
      .then(res => res.json())
      .then(data => {
        if (mounted) {
          setQuestionnaire(data);
        }
      });

    // 加载问题列表
    fetch(`/api/questions?questionnaireId=${id}`)
      .then(res => res.json())
      .then(data => {
        if (mounted) {
          setQuestions(data);
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  const handleSaveQuestionnaire = () => {
    if (questionnaire) {
      fetch('/api/questionnaires', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(questionnaire),
      });
    }
  };

  const handleAddQuestion = (type: string) => {
    const newQuestion: Omit<Question, 'id' | 'position' | 'createdAt'> = {
      type,
      content: `新${getQuestionTypeName(type)}问题`,
      options: type === 'radio' || type === 'checkbox' ? ['选项1', '选项2'] : [],
      required: false,
      conditions: null,
    };

    fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newQuestion,
        questionnaireId: params.id,
        position: questions.length,
      }),
    })
      .then(res => res.json())
      .then(data => {
        setQuestions(prev => [...prev, data]);
      });
  };

  const handleUpdateQuestion = (id: string, updates: Partial<Question>) => {
    fetch('/api/questions', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...updates }),
    });
    setQuestions(prev => prev.map(q => q.id === id ? { ...q, ...updates } : q));
  };

  const handleDeleteQuestion = (id: string) => {
    fetch(`/api/questions?id=${id}`, {
      method: 'DELETE',
    });
    setQuestions(prev => prev.filter(q => q.id !== id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = questions.findIndex(q => q.id === active.id);
      const newIndex = questions.findIndex(q => q.id === over?.id);
      const newQuestions = arrayMove(questions, oldIndex, newIndex);
      setQuestions(newQuestions);
      
      // 更新位置
      newQuestions.forEach((q, index) => {
        handleUpdateQuestion(q.id, { position: index });
      });
    }
  };

  const getQuestionTypeName = (type: string) => {
    const types = {
      radio: '单选',
      checkbox: '多选',
      text: '填空',
      rating: '评分',
    };
    return types[type as keyof typeof types] || type;
  };

  if (loading || !questionnaire) {
    return <div className="p-6">加载中...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">编辑问卷</h1>
        
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">问卷标题</label>
            <input
              type="text"
              value={questionnaire.title}
              onChange={(e) => setQuestionnaire({ ...questionnaire, title: e.target.value })}
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">问卷描述</label>
            <textarea
              value={questionnaire.description}
              onChange={(e) => setQuestionnaire({ ...questionnaire, description: e.target.value })}
              className="w-full p-2 border border-gray-300 rounded-md"
              rows={3}
            />
          </div>
          
          <div className="flex items-center mb-4">
            <input
              type="checkbox"
              checked={questionnaire.settings.anonymous}
              onChange={(e) => setQuestionnaire({ ...questionnaire, settings: { ...questionnaire.settings, anonymous: e.target.checked } })}
              className="mr-2"
            />
            <label>匿名填写</label>
          </div>
          
          <div className="flex items-center mb-4">
            <input
              type="checkbox"
              checked={questionnaire.settings.limitOnce}
              onChange={(e) => setQuestionnaire({ ...questionnaire, settings: { ...questionnaire.settings, limitOnce: e.target.checked } })}
              className="mr-2"
            />
            <label>限制每人填写一次</label>
          </div>
          
          <button
            onClick={handleSaveQuestionnaire}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            保存问卷设置
          </button>
        </div>
        
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">问题管理</h2>
          <div className="flex gap-2 mb-4">
            {['radio', 'checkbox', 'text', 'rating'].map((type) => (
              <button
                key={type}
                onClick={() => handleAddQuestion(type)}
                className="bg-gray-100 text-gray-800 px-3 py-2 rounded-md hover:bg-gray-200 transition-colors"
              >
                添加{getQuestionTypeName(type)}题
              </button>
            ))}
          </div>
          
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <SortableContext items={questions.map(q => q.id)} strategy={verticalListSortingStrategy}>
              {questions.map((question) => (
                question ? (
                  <SortableQuestion 
                    key={question.id} 
                    question={question} 
                    onUpdate={handleUpdateQuestion} 
                    onDelete={handleDeleteQuestion} 
                  />
                ) : null
              ))}
            </SortableContext>
          </DndContext>
        </div>
      </div>
    </div>
  );
};

export default EditQuestionnairePage;
