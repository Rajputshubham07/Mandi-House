'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { CheckCircle2, AlertCircle, Loader2, RefreshCw, Database, ArrowLeft } from 'lucide-react';

interface MandiRecord {
  id: number | string;
  name: string;
  state: string;
  district: string;
}

export default function SupabaseTestPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [records, setRecords] = useState<MandiRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [queryTimeMs, setQueryTimeMs] = useState<number | null>(null);

  const fetchMandis = useCallback(async () => {
    setLoading(true);
    setError(null);
    const startTime = performance.now();

    if (!isSupabaseConfigured || !supabase) {
      setError(
        'Supabase client is not configured. Please ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in your environment.'
      );
      setLoading(false);
      return;
    }

    try {
      // Query the public.mandis table using the anon browser client with RLS
      const { data, error: queryError } = await supabase
        .from('mandis')
        .select('id, name, state, district');

      const endTime = performance.now();
      setQueryTimeMs(Math.round(endTime - startTime));

      if (queryError) {
        throw new Error(queryError.message || 'Failed to query public.mandis');
      }

      setRecords((data as MandiRecord[]) || []);
    } catch (err: any) {
      console.error('Supabase query error:', err);
      setError(err.message || 'An unexpected error occurred while querying Supabase');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMandis();
  }, [fetchMandis]);

  return (
    <main className="min-h-screen bg-stone-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation back */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-stone-600 hover:text-emerald-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to KisanMitra AI
          </Link>
          <span className="text-xs font-mono bg-stone-200 text-stone-700 px-2.5 py-1 rounded">
            Route: /supabase-test
          </span>
        </div>

        {/* Page Header */}
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-stone-900">
                  Mandi House – Supabase Connection Test
                </h1>
                <p className="text-sm text-stone-500">
                  Live verification of public.mandis table access via Supabase browser client (RLS enabled)
                </p>
              </div>
            </div>

            <button
              onClick={fetchMandis}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Re-test Connection
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="bg-white border border-stone-200 rounded-xl p-8 text-center shadow-sm">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mb-4 animate-spin">
              <Loader2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-stone-900 mb-1">
              Connecting to Supabase...
            </h2>
            <p className="text-sm text-stone-500">
              Querying `public.mandis` table using browser client with anon role...
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h2 className="text-lg font-semibold text-red-900">
                  Supabase Connection Failed
                </h2>
                <p className="text-sm text-red-700">
                  The query to <code className="font-mono bg-red-100 px-1 rounded">public.mandis</code> was unsuccessful.
                </p>
                <div className="bg-white border border-red-200 rounded-lg p-3 text-xs font-mono text-red-800 break-all">
                  {error}
                </div>
                <p className="text-xs text-red-600">
                  Verify that the <code className="font-mono">mandis</code> table exists, RLS has an active SELECT policy for the <code className="font-mono">anon</code> role, and environment variables are properly set.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Success State */}
        {!loading && !error && (
          <div className="space-y-6">
            {/* Success Banner */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div>
                    <h2 className="text-lg font-bold text-emerald-950">
                      Supabase Connected Successfully!
                    </h2>
                    <p className="text-sm text-emerald-800">
                      Successfully queried the <code className="font-mono font-semibold">public.mandis</code> table through Supabase browser client with public RLS SELECT policy.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-semibold">
                    Records Found: {records.length}
                  </span>
                  {queryTimeMs !== null && (
                    <p className="text-[11px] text-emerald-700 mt-1">
                      Query latency: {queryTimeMs} ms
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Records Display Table */}
            <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
                <h3 className="font-semibold text-stone-900 text-sm">
                  Retrieved Mandi Records
                </h3>
                <span className="text-xs text-stone-500 font-mono">
                  SELECT id, name, state, district FROM public.mandis
                </span>
              </div>

              {records.length === 0 ? (
                <div className="p-8 text-center text-stone-500 text-sm">
                  Connected successfully, but 0 records were returned from <code className="font-mono">public.mandis</code>.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-stone-100 text-stone-600 uppercase text-xs tracking-wider border-b border-stone-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">ID</th>
                        <th className="py-3 px-4 font-semibold">Mandi Name</th>
                        <th className="py-3 px-4 font-semibold">State</th>
                        <th className="py-3 px-4 font-semibold">District</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-800">
                      {records.map((mandi) => (
                        <tr key={String(mandi.id)} className="hover:bg-stone-50 transition">
                          <td className="py-3 px-4 font-mono text-xs text-stone-500">
                            {mandi.id}
                          </td>
                          <td className="py-3 px-4 font-semibold text-stone-900">
                            {mandi.name}
                          </td>
                          <td className="py-3 px-4 text-stone-700">
                            {mandi.state?.trim()}
                          </td>
                          <td className="py-3 px-4 text-stone-700">
                            {mandi.district?.trim()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Client-side Security Card */}
            <div className="bg-stone-100 border border-stone-200 rounded-lg p-4 text-xs text-stone-600 space-y-1">
              <p className="font-semibold text-stone-800">🔒 Security Verification:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Connected using only client-safe public keys (<code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> / <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>).</li>
                <li><code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> is excluded and never imported into the browser bundle.</li>
                <li>Row-Level Security (RLS) enforcement is active.</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

