import React, { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  ClipboardCheck, MapPin, Package, Clock, AlertCircle, 
  CheckCircle2, List, Trash2, Edit3, X, Camera, Loader2,
  ChevronRight, ArrowLeft
} from 'lucide-react';
import Tesseract from 'tesseract.js';
import api from './api';

// バリデーションスキーマ
const reportSchema = z.object({
  customer_name: z.string().min(1, '顧客名は必須です'),
  address: z.string().min(1, '現場住所は必須です'),
  serial_number: z.string().min(1, 'シリアルナンバーは必須です'),
  status_adjustment: z.boolean().default(false),
  status_replacement: z.boolean().default(false),
  status_inspection: z.boolean().default(false),
  status_other: z.boolean().default(false),
  fault_code_exists: z.boolean().default(false),
  fault_code_content: z.string().optional(),
  parts_number: z.string().optional(),
  parts_quantity: z.number().min(0).optional(),
  work_hours: z.number().min(0).default(0),
  work_minutes: z.number().min(0).max(59).default(0),
});

type ReportFormValues = z.infer<typeof reportSchema>;

interface Report extends ReportFormValues {
  id: number;
  created_at: string;
}

const App: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [view, setView] = useState<'list' | 'form'>('list');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      work_hours: 0,
      work_minutes: 0,
      parts_quantity: 0,
    },
  });

  const faultCodeExists = watch('fault_code_exists');
  const statusReplacement = watch('status_replacement');

  const fetchReports = async () => {
    try {
      const response = await api.get('/api/reports');
      setReports(response.data);
    } catch (error) {
      console.error('Failed to fetch reports', error);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // OCR 処理
  const handleOcr = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setOcrLoading(true);
    try {
      const { data: { text } } = await Tesseract.recognize(file, 'eng+jpn');
      console.log('OCR Result:', text);

      // シリアルナンバーの抽出試行 (例: SN-XXXXX)
      const snMatch = text.match(/SN-?\s*([A-Z0-9]+)/i);
      if (snMatch) {
        setValue('serial_number', snMatch[0].toUpperCase());
      }

      // フォルトコードの抽出試行 (例: E-XXX)
      const faultMatch = text.match(/E-?\s*([0-9]+)/i);
      if (faultMatch) {
        setValue('fault_code_exists', true);
        setValue('fault_code_content', faultMatch[0].toUpperCase());
      }

      alert('OCR処理が完了しました。読み取れた情報を入力しました。');
    } catch (error) {
      console.error('OCR Error:', error);
      alert('OCR処理に失敗しました。');
    } finally {
      setOcrLoading(false);
    }
  };

  // 保存・更新
  const onSubmit = async (data: ReportFormValues) => {
    setLoading(true);
    try {
      if (editingId) {
        await api.put(`/api/reports/${editingId}`, data);
      } else {
        await api.post('/api/reports', data);
      }
      reset();
      setEditingId(null);
      setView('list');
      fetchReports();
    } catch (error) {
      console.error('Save error', error);
      alert('エラーが発生しました。');
    } finally {
      setLoading(false);
    }
  };

  // 削除
  const handleDelete = async (id: number) => {
    if (!window.confirm('この報告書を削除しますか？')) return;
    try {
      await api.delete(`/api/reports/${id}`);
      fetchReports();
    } catch (error) {
      console.error('Delete error', error);
    }
  };

  // 編集開始
  const startEdit = (report: Report) => {
    setEditingId(report.id);
    reset(report);
    setView('form');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] font-sans">
      {/* プレミアム・ナビゲーション */}
      <nav className="sticky top-0 z-10 bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-1.5 rounded-lg shadow-blue-200 shadow-lg">
              <ClipboardCheck className="text-white" size={20} />
            </div>
            <span className="font-bold text-lg tracking-tight">Report Manager</span>
          </div>
          
          {view === 'list' ? (
            <button 
              onClick={() => { setEditingId(null); reset(); setView('form'); }}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2 px-5 rounded-full transition-all flex items-center gap-2 shadow-md hover:shadow-lg active:scale-95"
            >
              新規報告
            </button>
          ) : (
            <button 
              onClick={() => setView('list')}
              className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-1 group"
            >
              <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
              戻る
            </button>
          )}
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-10 animate-in fade-in transition-all duration-300">
        {view === 'form' ? (
          <div className="space-y-8 max-w-2xl mx-auto">
            <div className="flex flex-col gap-2">
              <h1 className="text-3xl font-extrabold text-gray-900">
                {editingId ? '報告内容の編集' : '新規作業報告'}
              </h1>
              <p className="text-gray-500 font-medium tracking-wide">
                現場の詳細情報を入力してください。OCR機能で画像から抽出も可能です。
              </p>
            </div>

            {/* OCR セクション */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-6 flex flex-col md:flex-row items-center gap-6 shadow-sm">
              <div className="bg-white p-4 rounded-xl shadow-inner border border-blue-100 flex-shrink-0">
                <Camera size={32} className="text-blue-500" />
              </div>
              <div className="flex-grow text-center md:text-left">
                <h3 className="text-blue-900 font-bold mb-1">OCR らくらく入力</h3>
                <p className="text-blue-700 text-sm mb-4">製品の銘板や画面を撮影して、シリアル・フォルトを読み取ります</p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={ocrLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-6 rounded-lg transition-all flex items-center gap-2 mx-auto md:mx-0 shadow-sm disabled:bg-blue-300"
                >
                  {ocrLoading ? <Loader2 className="animate-spin" size={16} /> : <Camera size={16} />}
                  {ocrLoading ? '読み取り中...' : '画像をアップロード'}
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleOcr} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-10 bg-white p-8 md:p-10 rounded-3xl border border-gray-100 shadow-xl shadow-gray-200/50">
              {/* 基本情報 */}
              <div className="space-y-6">
                <div className="flex items-center gap-2 border-l-4 border-blue-600 pl-3">
                  <h2 className="font-bold text-gray-800 tracking-wide uppercase text-xs">基本情報</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 flex items-center gap-1 uppercase tracking-widest">
                      顧客名 <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('customer_name')}
                      className={`w-full bg-gray-50 p-3.5 border-2 rounded-2xl focus:bg-white focus:border-blue-500 outline-none transition-all font-medium ${errors.customer_name ? 'border-red-200 bg-red-50' : 'border-gray-100'}`}
                      placeholder="株式会社〇〇"
                    />
                    {errors.customer_name && <p className="text-[10px] uppercase font-bold text-red-500 pl-1">{errors.customer_name.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 flex items-center gap-1 uppercase tracking-widest">
                      シリアルナンバー <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('serial_number')}
                      className={`w-full bg-gray-50 p-3.5 border-2 rounded-2xl focus:bg-white focus:border-blue-500 outline-none transition-all font-medium ${errors.serial_number ? 'border-red-200 bg-red-50' : 'border-gray-100'}`}
                      placeholder="SN-000000"
                    />
                    {errors.serial_number && <p className="text-[10px] uppercase font-bold text-red-500 pl-1">{errors.serial_number.message}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 flex items-center gap-1 uppercase tracking-widest">
                    現場住所 <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      {...register('address')}
                      className={`w-full bg-gray-50 p-3.5 pl-12 border-2 rounded-2xl focus:bg-white focus:border-blue-500 outline-none transition-all font-medium ${errors.address ? 'border-red-200 bg-red-50' : 'border-gray-100'}`}
                      placeholder="現場の住所を入力"
                    />
                  </div>
                  {errors.address && <p className="text-[10px] uppercase font-bold text-red-500 pl-1">{errors.address.message}</p>}
                </div>
              </div>

              {/* 作業ステータス */}
              <div className="space-y-6">
                <div className="flex items-center gap-2 border-l-4 border-emerald-500 pl-3">
                  <h2 className="font-bold text-gray-800 tracking-wide uppercase text-xs">作業ステータス</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { key: 'adjustment', label: '調整' },
                    { key: 'replacement', label: '部品交換' },
                    { key: 'inspection', label: '点検' },
                    { key: 'other', label: 'その他' }
                  ].map((item) => (
                    <label 
                      key={item.key} 
                      className={`
                        flex flex-col items-center justify-center gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all active:scale-95
                        ${watch(`status_${item.key}` as any) 
                          ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm' 
                          : 'border-gray-100 bg-gray-50 text-gray-400 hover:bg-gray-100'}
                      `}
                    >
                      <input type="checkbox" {...register(`status_${item.key}` as any)} className="sr-only" />
                      <span className="text-sm font-bold">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 技術・部品詳細 */}
              <div className="space-y-8 bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-gray-800">
                    <AlertCircle size={18} className="text-orange-500" />
                    <span>技術詳細報告</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" {...register('fault_code_exists')} className="sr-only peer" />
                    <span className="mr-3 text-xs font-bold text-gray-500">フォルトあり</span>
                    <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
                  </label>
                </div>

                {faultCodeExists && (
                  <div className="animate-in slide-in-from-top-2 duration-300">
                    <textarea
                      {...register('fault_code_content')}
                      className="w-full bg-white p-4 border-2 border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all placeholder:text-gray-300 font-medium"
                      placeholder="フォルトコードの内容を入力してください"
                      rows={3}
                    />
                  </div>
                )}

                {statusReplacement && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-100 animate-in slide-in-from-top-2 duration-300">
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">部品番号</label>
                       <input
                        {...register('parts_number')}
                        className="w-full bg-white p-3 border-2 border-gray-100 rounded-2xl focus:border-emerald-500 outline-none transition-all font-medium"
                        placeholder="P-123-ABC"
                      />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">個数</label>
                       <input
                        type="number"
                        {...register('parts_quantity', { valueAsNumber: true })}
                        className="w-full bg-white p-3 border-2 border-gray-100 rounded-2xl focus:border-emerald-500 outline-none transition-all font-medium"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col md:flex-row md:items-center gap-6 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <Clock size={18} className="text-gray-400" />
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">総作業時間</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <input type="number" {...register('work_hours', { valueAsNumber: true })} className="w-20 bg-white p-2.5 text-center border-2 border-gray-100 rounded-xl focus:border-blue-500 outline-none font-bold" />
                      <span className="text-xs font-bold text-gray-400">時間</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="number" {...register('work_minutes', { valueAsNumber: true })} className="w-20 bg-white p-2.5 text-center border-2 border-gray-100 rounded-xl focus:border-blue-500 outline-none font-bold" />
                      <span className="text-xs font-bold text-gray-400">分</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 flex gap-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-grow bg-[#1E293B] hover:bg-black text-white font-bold py-4 rounded-2xl transition-all shadow-xl shadow-gray-200 flex items-center justify-center gap-2 disabled:bg-gray-400 active:scale-[0.98]"
                >
                  {loading ? <Loader2 className="animate-spin" /> : <CheckCircle2 size={24} />}
                  {editingId ? '変更を保存する' : '報告書を提出する'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2">
                <h1 className="text-4xl font-black text-[#1E293B] tracking-tight">Activity Log</h1>
                <p className="text-gray-500 font-medium">これまでに提出された最新の作業報告一覧です</p>
              </div>
              <div className="bg-white p-2 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-1">
                <div className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-sm font-bold">
                  Total: {reports.length}
                </div>
              </div>
            </div>

            {reports.length === 0 ? (
              <div className="bg-white rounded-[2rem] p-20 flex flex-col items-center justify-center text-center border border-gray-100 shadow-sm">
                <div className="bg-gray-50 p-6 rounded-full mb-6">
                  <List size={48} className="text-gray-200" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">まだ報告書がありません</h3>
                <p className="text-gray-400 max-w-xs">右上のボタンから最初の作業報告を作成しましょう</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {reports.map((report) => (
                  <div key={report.id} className="group bg-white rounded-[2rem] border border-gray-100 p-8 shadow-sm hover:shadow-2xl hover:shadow-gray-200/50 transition-all duration-500 hover:-translate-y-1 flex flex-col h-full relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-all flex gap-3">
                      <button 
                        onClick={() => startEdit(report)}
                        className="bg-white text-blue-600 p-2 rounded-full shadow-lg border border-gray-50 hover:bg-blue-600 hover:text-white transition-colors animate-in slide-in-from-right-4"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button 
                         onClick={() => handleDelete(report.id)}
                         className="bg-white text-red-600 p-2 rounded-full shadow-lg border border-gray-50 hover:bg-red-600 hover:text-white transition-colors animate-in slide-in-from-right-2"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="mb-6">
                      <span className="text-[10px] font-black uppercase text-blue-600 tracking-[0.2em] mb-2 block">
                        {new Date(report.created_at).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' })}
                      </span>
                      <h3 className="text-xl font-extrabold text-[#1E293B] leading-tight line-clamp-2 min-h-[3.5rem] group-hover:text-blue-600 transition-colors">
                        {report.customer_name}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-8">
                      {report.status_adjustment && <span className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-black uppercase tracking-wider rounded-lg">Adjustment</span>}
                      {report.status_replacement && <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-wider rounded-lg">Parts Replacement</span>}
                      {report.status_inspection && <span className="px-3 py-1 bg-purple-50 text-purple-700 text-[10px] font-black uppercase tracking-wider rounded-lg">Inspection</span>}
                    </div>

                    <div className="mt-auto space-y-4">
                      <div className="flex items-center gap-3 text-gray-400">
                        <MapPin size={16} />
                        <span className="text-xs font-bold truncate">{report.address}</span>
                      </div>
                      
                      <div className="pt-6 border-t border-gray-50 flex items-center justify-between">
                         <div className="flex items-center gap-1.5">
                           <Clock size={16} className="text-gray-300" />
                           <span className="text-sm font-black text-gray-800">{report.work_hours}h {report.work_minutes}m</span>
                         </div>
                         <div className="bg-gray-50 px-3 py-1.5 rounded-xl flex items-center gap-2 group-hover:bg-blue-50 transition-colors">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest group-hover:text-blue-400">S/N</span>
                            <span className="text-xs font-black text-gray-700 group-hover:text-blue-700">{report.serial_number}</span>
                         </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
