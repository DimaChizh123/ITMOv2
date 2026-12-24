import { Box, Card, CardContent, Typography } from '@mui/material';
import type { Stats } from '../api/types';
import { DESIGN_TOKENS } from '../theme';
import { Icon, type IconName } from './Icons';

interface StatsCardsProps {
  stats: Stats | null;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const errorShare =
    stats && stats.totalRuns > 0
      ? Math.round(((stats.totalRuns - stats.flawlessRuns) / stats.totalRuns) * 100)
      : null;

  const metrics: { icon: IconName; label: string; value: string; detail: string }[] = [
    {
      icon: 'stack',
      label: 'Сыграно партий',
      value: stats ? String(stats.totalRuns) : '—',
      detail: 'Всего в журнале',
    },
    {
      icon: 'trophy',
      label: 'Лучшее время',
      value: stats?.bestTimeFormatted ?? '—',
      detail: 'Личный рекорд',
    },
    {
      icon: 'clock',
      label: 'Среднее время',
      value: stats?.averageTimeFormatted ?? '—',
      detail: 'По всем партиям',
    },
    {
      icon: 'target',
      label: 'Процент ошибок',
      value: errorShare === null ? '—' : `${errorShare}%`,
      detail: 'Доля партий с ошибками',
    },
  ];

  return (
    <Box
      component="section"
      aria-label="Сводка по партиям"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
        gap: { xs: 1.5, sm: 2 },
      }}
    >
      {metrics.map((metric) => (
        <Card key={metric.label} component="article" sx={{ minWidth: 0 }}>
          <CardContent sx={{ p: { xs: 1.75, sm: 2.25, lg: 2.5 }, '&:last-child': { pb: { xs: 1.75, sm: 2.25, lg: 2.5 } } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 } }}>
              <Box
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  width: { xs: 32, sm: 36 },
                  height: { xs: 32, sm: 36 },
                  borderRadius: '8px',
                  bgcolor: DESIGN_TOKENS.rustTint,
                  color: DESIGN_TOKENS.rust,
                  flexShrink: 0,
                }}
              >
                <Icon name={metric.icon} size={18} />
              </Box>
              <Typography
                component="h2"
                variant="body2"
                sx={{ fontWeight: 500, lineHeight: 1.25 }}
              >
                {metric.label}
              </Typography>
            </Box>

            <Typography
              component="p"
              sx={{
                mt: 1.25,
                fontFamily: DESIGN_TOKENS.fontMono,
                fontSize: { xs: '1.55rem', sm: '2rem', lg: '2.25rem' },
                lineHeight: 1,
                fontWeight: 600,
                letterSpacing: '-0.06em',
                color: DESIGN_TOKENS.ink,
              }}
            >
              {metric.value}
            </Typography>

            <Typography variant="body2" sx={{ mt: 1, fontSize: '0.84rem' }}>
              {metric.detail}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
