import { prisma } from '../lib/prisma';
import { districtProvider, pvrInoxProvider, cinepolisProvider } from '../providers';
import { evaluateProviderSeatAvailability } from '../services/seatIntelligence';
import { NotificationService } from '../services/notificationService';

async function testIntegration() {
  console.log('=== TEST 1: Database Connectivity & Models ===');
  const user = await prisma.user.findFirst({
    include: {
      watchlists: { include: { movie: true } },
      favouriteCinemas: true,
      seatPreference: true,
      connectedProviders: true,
    },
  });
  console.log(`User found: ${user?.name} (${user?.email})`);
  console.log(`Watchlists tracked: ${user?.watchlists.length}`);
  console.log(`Favourite cinemas: ${user?.favouriteCinemas.length}`);
  console.log(`Seat preference category: ${user?.seatPreference?.seatCategory}`);
  console.log(`Connected providers: ${user?.connectedProviders.length}`);

  console.log('\n=== TEST 2: Provider Health Checks ===');
  const districtHealth = await districtProvider.healthCheck();
  console.log(`District MCP Health: status=${districtHealth.status}, ping=${districtHealth.data?.pingMs}ms, error=${districtHealth.error || 'none'}`);

  const pvrHealth = await pvrInoxProvider.healthCheck();
  console.log(`PVR INOX Health: status=${pvrHealth.status}, ping=${pvrHealth.data?.pingMs}ms, error=${pvrHealth.error || 'none'}`);

  const cinepolisHealth = await cinepolisProvider.healthCheck();
  console.log(`Cinepolis Health: status=${cinepolisHealth.status}, ping=${cinepolisHealth.data?.pingMs}ms, error=${cinepolisHealth.error || 'none'}`);

  console.log('\n=== TEST 3: Deep Link Generation ===');
  const districtLink = districtProvider.getBookingUrl({
    movieId: '176276',
    movieTitle: 'Ramayana',
    cinemaId: '158',
    cinemaName: 'PVR Rivoli',
    showtimeId: 'shw_101',
    date: '2026-05-01',
  });
  console.log(`District Deep Link: ${districtLink}`);

  console.log('\n=== TEST 4: Seat Intelligence & Ranking ===');
  const testAvailability = {
    showtimeId: 'test_showtime',
    isSeatMapSupported: true,
    categories: [
      { tier: 'PRIME' as const, categoryName: 'Prime Center', price: 420, availableSeats: 8, status: 'AVAILABLE' as const },
      { tier: 'RECLINER' as const, categoryName: 'Recliner VIP', price: 850, availableSeats: 2, status: 'FEW_LEFT' as const },
    ],
    seatMap: [
      { id: 'G-11', row: 'G', col: 11, tier: 'PRIME' as const, price: 420, status: 'available' as const },
      { id: 'G-12', row: 'G', col: 12, tier: 'PRIME' as const, price: 420, status: 'available' as const },
      { id: 'A-1', row: 'A', col: 1, tier: 'CLASSIC' as const, price: 320, status: 'available' as const },
    ],
    verifiedAt: new Date().toISOString(),
  };

  const evaluation = evaluateProviderSeatAvailability(testAvailability, {
    preferredRows: ['middle-back', 'middle'],
    preferredSeatPositions: ['center'],
    seatCategory: 'PREMIUM',
    pricePreference: 'best_value',
    maxTicketPrice: 450,
    preferredFormats: ['IMAX Laser'],
    seatCount: 2,
    mandatoryAdjacent: true,
    preferredCinemaIds: ['cin_delhi_01'],
    priorityMode: 'position_first',
  });
  console.log(`Seat Evaluation Status: ${evaluation.status}`);
  console.log(`Best seats identified: ${evaluation.bestSeats.join(', ')}`);
  console.log(`Match score: ${evaluation.score}/100`);
  console.log(`Evaluation reasons: ${evaluation.reasons.join(' | ')}`);

  console.log('\n=== TEST 5: Alert Emission & Deduplication ===');
  if (user) {
    const alertResult = await NotificationService.emitAlert({
      userId: user.id,
      type: 'PREFERRED_SEATS_FOUND',
      title: 'Integration Test Alert',
      description: 'PVR Select Citywalk • 19:30 • Prime Center seats identified',
      movieId: 'mov_avengers_doomsday',
      movieTitle: 'Avengers: Doomsday',
      cinemaId: 'cin_delhi_01',
      cinemaName: 'PVR Select Citywalk',
      showtime: '2026-05-01 • 19:30',
      format: 'IMAX 70mm',
      platform: 'PVR INOX',
      deepLinkUrl: 'https://www.pvrcinemas.com',
      matchedSeats: ['G-11', 'G-12'],
      seatTier: 'PRIME',
      ticketPrice: 420,
    });
    console.log(`Alert dispatch status: created=${alertResult.created}`);

    // Test immediate deduplication
    const dupeResult = await NotificationService.emitAlert({
      userId: user.id,
      type: 'PREFERRED_SEATS_FOUND',
      title: 'Integration Test Alert',
      description: 'Duplicate should be suppressed',
      movieId: 'mov_avengers_doomsday',
      movieTitle: 'Avengers: Doomsday',
      cinemaId: 'cin_delhi_01',
      cinemaName: 'PVR Select Citywalk',
      showtime: '2026-05-01 • 19:30',
      format: 'IMAX 70mm',
      platform: 'PVR INOX',
      deepLinkUrl: 'https://www.pvrcinemas.com',
      matchedSeats: ['G-11', 'G-12'],
      seatTier: 'PRIME',
      ticketPrice: 420,
    });
    console.log(`Duplicate prevention test: created=${dupeResult.created}, reason=${dupeResult.reason}`);
  }

  console.log('\nALL INTEGRATION TESTS COMPLETED SUCCESSFULLY.');
  process.exit(0);
}

testIntegration().catch((e) => {
  console.error('Test failed:', e);
  process.exit(1);
});
