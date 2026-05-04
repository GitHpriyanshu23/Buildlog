import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import AsciiBanner from '../components/AsciiBanner';
import TerminalBar from '../components/TerminalBar';
import ProfileCard from '../components/ProfileCard';
import StatsRow from '../components/StatsRow';
import CommitsTab from '../components/CommitsTab';
import BuildLogTab from '../components/BuildLogTab';
import MilestonesTab from '../components/MilestonesTab';
import ActivityTab from '../components/ActivityTab';
import ShareModal from '../components/ShareModal';
import InputBar from '../components/InputBar';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { processGitHubData, ProcessedData } from '../lib/github';

type Tab = 'commits' | 'buildlog' | 'milestones' | 'activity';

const DEMO_TAGS = ['#buildinpublic', '#100daysofcode', '#opensrc', 'indie hacker'];

interface Props {
  initialUsername?: string;
}

export default function Dashboard({ initialUsername }: Props) {
  const [, navigate] = useLocation();
  const [username, setUsername] = useState(initialUsername || '');
  const [xHandle, setXHandle] = useState('');
  const [data, setData] = useState<ProcessedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('commits');
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (initialUsername) {
      loadData(initialUsername, '');
    }
  }, [initialUsername]);

  async function loadData(user: string, xh: string) {
    setLoading(true);
    setError('');
    setData(null);
    try {
      const result = await processGitHubData(user, xh);
      setData(result);
      setUsername(user);
      // auto-detect X handle from GitHub profile
      const resolvedX = xh || result.user.twitter_username || '';
      setXHandle(resolvedX);
      navigate(`/${user}`, { replace: true });
    } catch (e: any) {
      setError(e.message || 'failed to load github data');
    } finally {
      setLoading(false);
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'commits', label: 'commits' },
    { id: 'buildlog', label: 'build log' },
    { id: 'milestones', label: 'milestones' },
    { id: 'activity', label: 'activity' },
  ];

  const effectiveXHandle = xHandle || data?.user?.twitter_username || '';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' }}>
      {/* Top bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 24px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ color: 'var(--accent)', fontWeight: 'bold', fontSize: '14px' }}>
            {'>'} buildlog
          </span>
          {username && (
            <span style={{ color: 'var(--dim)', fontSize: '11px' }}>/{username}</span>
          )}
        </div>
        <ThemeSwitcher />
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '16px 20px' }}>
        <AsciiBanner />
        <TerminalBar username={username} xHandle={effectiveXHandle} />
        <InputBar
          onGenerate={loadData}
          loading={loading}
          initialUsername={username}
          initialXHandle={effectiveXHandle}
        />

        {error && (
          <div style={{
            background: 'rgba(255,68,68,0.08)',
            border: '1px solid rgba(255,68,68,0.3)',
            color: '#ff6666',
            padding: '12px 16px',
            marginBottom: '16px',
            fontSize: '12px',
          }}>
            <span style={{ opacity: 0.6 }}>error:</span> {error}
          </div>
        )}

        {loading && (
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            padding: '32px',
            textAlign: 'center',
            color: 'var(--dim)',
            fontSize: '12px',
            marginBottom: '16px',
          }}>
            <div style={{ marginBottom: '8px' }}>
              <span style={{ color: 'var(--accent)' }}>⟳</span> fetching data for{' '}
              <span style={{ color: 'var(--accent)' }}>{username}</span>
              <span className="cursor-blink" style={{ color: 'var(--accent)' }}>_</span>
            </div>
            <div style={{ fontSize: '10px', color: 'var(--dim)' }}>
              pulling repos · commits · activity · x profile...
            </div>
          </div>
        )}

        {!data && !loading && !error && (
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            padding: '48px 24px',
            textAlign: 'center',
            marginBottom: '16px',
          }}>
            <div style={{ color: 'var(--dim)', fontSize: '12px', marginBottom: '10px' }}>
              enter a github username to generate your build-in-public dashboard
            </div>
            <div style={{ color: 'var(--accent)', fontSize: '11px', opacity: 0.7 }}>
              try: torvalds · sindresorhus · gaearon · yyx990803
            </div>
          </div>
        )}

        {data && !loading && (
          <>
            <ProfileCard
              user={data.user}
              xHandle={effectiveXHandle}
              tags={DEMO_TAGS}
              onShareCard={() => setShowModal(true)}
            />

            <StatsRow
              commits={data.totalCommits}
              projects={data.repos.filter(r => !r.fork).length}
              xFollowers={data.xProfile?.followers ?? null}
              xPosts={data.xProfile?.statusesCount ?? null}
              streak={data.streak}
            />

            {/* Tabs */}
            <div style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
            }}>
              <div style={{
                display: 'flex',
                borderBottom: '1px solid var(--border)',
                padding: '0 8px',
                overflowX: 'auto',
              }}>
                {tabs.map(t => (
                  <button
                    key={t.id}
                    className={`tab-btn ${tab === t.id ? 'active' : ''}`}
                    onClick={() => setTab(t.id)}
                  >
                    [{t.label}]
                  </button>
                ))}
              </div>

              <div style={{ padding: '16px' }}>
                {tab === 'commits' && <CommitsTab commits={data.recentCommits} />}
                {tab === 'buildlog' && (
                  <BuildLogTab
                    repos={data.repos}
                    xHandle={effectiveXHandle}
                    username={username}
                  />
                )}
                {tab === 'milestones' && <MilestonesTab repos={data.repos} />}
                {tab === 'activity' && (
                  <ActivityTab
                    activityMap={data.activityMap}
                    xPosts={data.xProfile?.statusesCount ?? null}
                    xHandle={effectiveXHandle}
                    xTweets={data.xTweets}
                  />
                )}
              </div>
            </div>

            <div style={{
              marginTop: '24px',
              borderTop: '1px solid var(--border)',
              padding: '16px 0',
              color: 'var(--dim)',
              fontSize: '10px',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
            }}>
              <span>buildlog.dev/{username} · build in public</span>
              <span>github api (no auth) · data may be partial without token</span>
            </div>
          </>
        )}
      </div>

      {showModal && data && (
        <ShareModal
          user={data.user}
          repos={data.repos}
          totalCommits={data.totalCommits}
          streak={data.streak}
          xHandle={effectiveXHandle}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
