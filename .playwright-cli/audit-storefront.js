async (page) => {
  const errors = [];
  const failedRequests = [];
  const ytResponses = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    const u = r.url();
    if (u.includes('youtube')) {
      ytResponses.push({ url: u.slice(0, 140), status: r.status() });
    }
    if (u.startsWith('http://localhost:3000/api') && r.status() >= 500) {
      failedRequests.push({ url: u, status: r.status() });
    }
  });

  // 1. Account popup 320x568 & 1440x900
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  const btn = page.locator('button[aria-label*="Account menu"]').first();
  await btn.click();
  const menu = page.locator('[role=menu][aria-label="Customer account menu"]');
  await menu.waitFor({ state: 'visible' });
  const btnBox320 = await btn.boundingBox();
  const menuBox320 = await menu.boundingBox();
  await page.screenshot({ path: '.playwright-cli/post-fix-account-popup-320.png' });
  await btn.click({ timeout: 3000 });
  const closedBy2ndClick320 = await menu.isHidden();
  await btn.click();
  await menu.waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  const closedByEsc = await menu.isHidden();
  await btn.click();
  await menu.waitFor({ state: 'visible' });
  await page.mouse.click(10, 480);
  const closedByOutside = await menu.isHidden();

  await page.setViewportSize({ width: 1440, height: 900 });
  await btn.click();
  await menu.waitFor({ state: 'visible' });
  const btnBox1440 = await btn.boundingBox();
  const menuBox1440 = await menu.boundingBox();
  await btn.click({ timeout: 3000 });
  const closedBy2ndClick1440 = await menu.isHidden();

  // 2. Homepage real API check + section order + screenshots
  const featuredRealRes = await page.evaluate(async () => {
    const r = await fetch('/api/reviews/featured');
    const j = await r.json();
    return { status: r.status, count: (j.reviews || []).length };
  });

  const orderDesktop = await page.evaluate(() => {
    const getTop = (sel) => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : null;
    };
    const getBottom = (sel) => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().bottom + window.scrollY) : null;
    };
    return {
      featuredTop: getTop('#featured-products-heading'),
      reviewsTop: getTop('#happy-clients-heading'),
      bottomPromoTop: getTop('[aria-label="Bottom promotional banner"]'),
      bottomPromoBottom: getBottom('[aria-label="Bottom promotional banner"]'),
      footerTop: getTop('footer'),
    };
  });

  await page.locator('[aria-label="Bottom promotional banner"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.playwright-cli/post-fix-homepage-bottom-desktop.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#happy-clients-heading').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.playwright-cli/post-fix-homepage-bottom-mobile.png' });

  // 2b. Verify 4-card Customer Review grid visual responsiveness via temporary route intercept (does NOT touch Atlas DB)
  await page.route('**/api/reviews/featured', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        reviews: [
          {
            _id: 'rev1',
            userName: 'Rafiqul Islam',
            rating: 5,
            title: 'Genuine product & fast Dhaka delivery',
            comment: 'Ordered in the morning and received sealed original packaging the next day. Cash on delivery worked smoothly.',
            verifiedPurchase: true,
            createdAt: '2026-11-26T10:00:00.000Z',
            productId: { _id: 'p1', name: 'Motivational Books Focus Set', slug: 'motivational-books-focus-set', imageUrl: '' },
          },
          {
            _id: 'rev2',
            userName: 'Nusrat Jahan',
            rating: 5,
            title: 'Great build quality',
            comment: 'Very impressed with the finish and packaging. Exactly matches the description and photos.',
            verifiedPurchase: true,
            createdAt: '2026-11-25T10:00:00.000Z',
            productId: { _id: 'p1', name: 'Motivational Books Focus Set', slug: 'motivational-books-focus-set', imageUrl: '' },
          },
          {
            _id: 'rev3',
            userName: 'Tanvir Ahmed',
            rating: 4,
            title: 'Worth the price',
            comment: 'Clean delivery experience to Chattogram and responsive support when I confirmed my address.',
            verifiedPurchase: true,
            createdAt: '2026-11-24T10:00:00.000Z',
            productId: { _id: 'p1', name: 'Motivational Books Focus Set', slug: 'motivational-books-focus-set', imageUrl: '' },
          },
          {
            _id: 'rev4',
            userName: 'Farhana Kabir',
            rating: 5,
            title: 'Highly recommended',
            comment: 'Smooth checkout and quick dispatch. Will definitely order again from NOVARA COMMERCE.',
            verifiedPurchase: true,
            createdAt: '2026-11-23T10:00:00.000Z',
            productId: { _id: 'p1', name: 'Motivational Books Focus Set', slug: 'motivational-books-focus-set', imageUrl: '' },
          },
        ],
      }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  const reviewCardCount = await page.locator('#happy-clients-heading').locator('..').locator('..').locator('article').count();
  await page.locator('#happy-clients-heading').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.playwright-cli/post-fix-reviews-4cards-desktop.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#happy-clients-heading').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.playwright-cli/post-fix-reviews-4cards-mobile.png' });
  await page.unroute('**/api/reviews/featured');

  // 3. YouTube Product Video Modal
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000/product/motivational-books-focus-set', { waitUntil: 'networkidle' });
  await page.locator('button', { hasText: /Watch (Product )?Video/i }).first().click();
  const iframe = page.locator('iframe[title*="product video"]');
  await iframe.waitFor({ state: 'visible', timeout: 8000 });
  await page.waitForTimeout(3500);
  const videoInfoDesktop = await page.evaluate(() => {
    const f = document.querySelector('iframe[title*="product video"]');
    const ytLink = document.querySelector('a[href*="youtube.com/watch"]');
    return {
      src: f ? f.getAttribute('src') : null,
      referrerPolicy: f ? f.getAttribute('referrerpolicy') : null,
      allow: f ? f.getAttribute('allow') : null,
      rect: f ? f.getBoundingClientRect() : null,
      watchHref: ytLink ? ytLink.getAttribute('href') : null,
      watchTarget: ytLink ? ytLink.getAttribute('target') : null,
      watchRel: ytLink ? ytLink.getAttribute('rel') : null,
    };
  });
  await page.screenshot({ path: '.playwright-cli/post-fix-video-modal-desktop.png' });

  await page.setViewportSize({ width: 320, height: 568 });
  await page.waitForTimeout(300);
  const mobileModalOverflow = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    rect: document.querySelector('iframe[title*="product video"]')?.getBoundingClientRect(),
  }));
  await page.screenshot({ path: '.playwright-cli/post-fix-video-modal-mobile.png' });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => {
    window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://www.youtube-nocookie.com',
      data: JSON.stringify({ event: 'onError', info: 150 }),
    }));
  });
  await page.waitForTimeout(200);
  const errorFallbackVisible = await page.getByText('Unable to play embedded video').isVisible();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const iframesAfterClose = await page.evaluate(() => document.querySelectorAll('iframe').length);

  // 4. 11-viewport responsive sweep across storefront routes
  const viewports = [
    [320, 568], [360, 800], [375, 812], [390, 844], [430, 932],
    [768, 1024], [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080],
  ];
  const routes = [
    '/',
    '/shop',
    '/product/motivational-books-focus-set',
    '/cart',
    '/checkout',
    '/login',
    '/register',
    '/wishlist',
    '/deals',
    '/about',
    '/contact',
    '/track-order',
  ];
  const sweepIssues = [];
  for (const [w, h] of viewports) {
    await page.setViewportSize({ width: w, height: h });
    for (const r of routes) {
      await page.goto('http://localhost:3000' + r, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      const check = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - window.innerWidth;
        const broken = Array.from(document.querySelectorAll('img'))
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => img.getAttribute('src'));
        return { overflow, broken };
      });
      if (check.overflow > 1 || check.broken.length > 0) {
        sweepIssues.push({ viewport: `${w}x${h}`, route: r, ...check });
      }
    }
  }

  // 5. 20-second Advertisement Popup timing, exclusion, broken-image hiding, close & session suppression
  await page.route('**/api/marketing/public/popups', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        popups: [
          {
            _id: 'test-popup-20s',
            title: '20-Second Welcome Offer',
            description: 'Save 15% on your first electronics or fashion order.',
            ctaText: 'Explore Deals',
            ctaUrl: '/deals',
            imageUrl: 'https://invalid.novara.test/broken-image.png',
            couponCode: 'NOVARA15',
            displayFrequency: 'once_per_session',
            delaySeconds: 20,
            targetPages: ['*'],
            isEnabled: true,
          },
        ],
      }),
    });
  });

  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => {
    window.localStorage.removeItem('novara_popup_dismissed');
    window.sessionStorage.removeItem('novara_popup_session');
  });
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(5000);
  const popupAt5s = await page.locator('[role=dialog][aria-labelledby="promo-popup-title"]').count();
  await page.waitForTimeout(10000);
  const popupAt15s = await page.locator('[role=dialog][aria-labelledby="promo-popup-title"]').count();
  await page.waitForTimeout(6000);
  const popupAt21s = await page.locator('[role=dialog][aria-labelledby="promo-popup-title"]').count();
  const popupBrokenImgCount = await page.locator('[role=dialog][aria-labelledby="promo-popup-title"] img').count();
  const popupOverflow320 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.screenshot({ path: '.playwright-cli/post-fix-promo-popup-320.png' });
  await page.locator('button[aria-label="Close promotional popup"]').click();
  const popupAfterClose = await page.locator('[role=dialog][aria-labelledby="promo-popup-title"]').count();
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2100);
  const popupAfterReloadSession = await page.locator('[role=dialog][aria-labelledby="promo-popup-title"]').count();
  await page.unroute('**/api/marketing/public/popups');

  return {
    accountPopup320: {
      btnBox320,
      menuBox320,
      overlapFree: Boolean(btnBox320 && menuBox320 && menuBox320.top >= btnBox320.bottom),
      closedBy2ndClick320,
      closedByEsc,
      closedByOutside,
      closedBy2ndClick1440,
    },
    featuredRealRes,
    orderDesktop,
    reviewCardCount,
    videoInfoDesktop,
    mobileModalOverflow,
    errorFallbackVisible,
    iframesAfterClose,
    ytResponses,
    sweepRoutesTested: routes.length,
    sweepViewportsTested: viewports.length,
    sweepIssuesCount: sweepIssues.length,
    sweepIssues,
    popupVerification: {
      popupAt5s,
      popupAt15s,
      popupAt21s,
      popupBrokenImgCount,
      popupOverflow320,
      popupAfterClose,
      popupAfterReloadSession,
    },
    pageErrors: errors,
    failedRequests,
  };
}
