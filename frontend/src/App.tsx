import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ClipboardCheck, MapPin, Package, Clock, AlertCircle, CheckCircle2, List } from 'lucide-react';
import api from './api';

// バリデーションスキーマの定義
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
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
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

  // 一覧の取得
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

  // フォーム送信
  const onSubmit = async (data: ReportFormValues) => {
    setLoading(true);
    setSuccess(null);
    try {
      await api.post('/api/reports', data);
      setSuccess('報告書を保存しました！');
      reset();
      fetchReports();
    } catch (error) {
      console.error('Failed to save report', error);
      alert('保存に失敗しました。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <header className="bg-blue-600 text-white shadow-md py-6 px-4 mb-8">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <ClipboardCheck size={32} />
          <h1 className="text-2xl font-bold">作業報告書管理システム</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 space-y-8">
        {/* 入力フォーム */}
        <section className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <ClipboardCheck className="text-blue-500" />
            新規報告書入力
          </h2>

          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-md flex items-center gap-2">
              <CheckCircle2 size={20} />
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* 基本情報 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-1">
                  顧客名 <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('customer_name')}
                  className={`w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none ${errors.customer_name ? 'border-red-500' : 'border-gray-300'}`}
                  placeholder="株式会社 〇〇"
                />
                {errors.customer_name && <p className="text-xs text-red-500">{errors.customer_name.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-1">
                  対象製品シリアルナンバー <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('serial_number')}
                  className={`w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none ${errors.serial_number ? 'border-red-500' : 'border-gray-300'}`}
                  placeholder="SN-12345678"
                />
                {errors.serial_number && <p className="text-xs text-red-500">{errors.serial_number.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-1 text-gray-700">
                <MapPin size={16} />
                現場住所 <span className="text-red-500">*</span>
              </label>
              <input
                {...register('address')}
                className={`w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none ${errors.address ? 'border-red-500' : 'border-gray-300'}`}
                placeholder="東京都千代田区1-1-1"
              />
              {errors.address && <p className="text-xs text-red-500">{errors.address.message}</p>}
            </div>

            {/* 作業内容ステータス */}
            <div className="space-y-3 pt-4 border-t">
              <label className="text-sm font-semibold">作業内容（複数選択可）</label>
              <div className="flex flex-wrap gap-4">
                {['adjustment', 'replacement', 'inspection', 'other'].map((item) => {
                  const labels: Record<string, string> = {
                    adjustment: '調整',
                    replacement: '部品交換',
                    inspection: '点検',
                    other: 'その他'
                  };
                  return (
                    <label key={item} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        {...register(`status_${item}` as any)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm">{labels[item]}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* 技術詳細 */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <AlertCircle size={16} className="text-gray-500" />
                技術詳細
              </h3>

              <div className="flex items-center gap-4">
                <label className="text-sm font-medium">フォルトコードの有無</label>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" {...register('fault_code_exists')} className="sr-only peer" />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {faultCodeExists && (
                <div className="space-y-2 animate-fadeIn">
                  <label className="text-sm font-medium">フォルトコード内容</label>
                  <textarea
                    {...register('fault_code_content')}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none h-20"
                    placeholder="エラーコード：E-01 など"
                  />
                </div>
              )}

              {statusReplacement && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-l-4 border-blue-200 pl-4 animate-fadeIn">
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-1">
                      <Package size={14} />
                      交換部品番号
                    </label>
                    <input
                      {...register('parts_number')}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="PART-999"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">個数</label>
                    <input
                      type="number"
                      {...register('parts_quantity', { valueAsNumber: true })}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4 pt-2">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-gray-500" />
                  <label className="text-sm font-medium">作業時間：</label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    {...register('work_hours', { valueAsNumber: true })}
                    className="w-16 p-2 border border-gray-300 rounded-md text-center outline-none"
                  />
                  <span className="text-sm">時間</span>
                  <input
                    type="number"
                    {...register('work_minutes', { valueAsNumber: true })}
                    className="w-16 p-2 border border-gray-300 rounded-md text-center outline-none"
                  />
                  <span className="text-sm">分</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-md transition-colors shadow-sm flex justify-center items-center gap-2 disabled:bg-blue-300"
            >
              {loading ? '送信中...' : '報告書を保存する'}
              {!loading && <CheckCircle2 size={20} />}
            </button>
          </form>
        </section>

        {/* 履歴リスト */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <List className="text-blue-500" />
            最近の作業報告
          </h2>

          <div className="grid gap-4">
            {reports.length === 0 ? (
              <p className="text-center text-gray-500 py-10 bg-white rounded-lg border">データがありません</p>
            ) : (
              reports.map((report) => (
                <div key={report.id} className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-lg">{report.customer_name}</h3>
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <MapPin size={12} /> {report.address}
                      </p>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(report.created_at).toLocaleString('ja-JP')}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-4">
                    {report.status_adjustment && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-medium">調整</span>
                    )}
                    {report.status_replacement && (
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">部品交換</span>
                    )}
                    {report.status_inspection && (
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full font-medium">点検</span>
                    )}
                    {report.status_other && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full font-medium">その他</span>
                    )}
                  </div>

                  <div className="text-sm grid grid-cols-2 gap-y-2 text-gray-600">
                    <p>Serial: <span className="text-gray-900 font-medium">{report.serial_number}</span></p>
                    <p>時間: <span className="text-gray-900 font-medium">{report.work_hours}時{report.work_minutes}分</span></p>
                    {report.fault_code_exists && (
                      <p className="col-span-2">Fault: <span className="text-red-600">{report.fault_code_content}</span></p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
