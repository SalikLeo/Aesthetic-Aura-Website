/**
 * Aesthetic Aura Clinic — Unified Clinic Database & Sync Engine
 * Powers both the public patient website (Treatments, Blog Journal & Online Booking)
 * and the full Web Admin Clinic Management System.
 *
 * Storage: Browser localStorage + JSON Backup/Restore + optional Supabase Cloud Sync.
 */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'aa_clinic_db_v1';
  const CART_KEY = 'aa_shop_cart_v1';

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatCurrency(val) {
    const n = Number(val || 0);
    return `Rs. ${Math.round(n).toLocaleString('en-PK')}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function offsetDateISO(daysDelta) {
    const d = new Date();
    d.setDate(d.getDate() + daysDelta);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function monthISO(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  function nowTime24(dateObj) {
    const d = dateObj || new Date();
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }

  function extractTime24(timeStr, createdAt) {
    if (timeStr && /^\d{1,2}:\d{2}/.test(String(timeStr).trim())) {
      const parts = String(timeStr).trim().split(':');
      return `${String(parseInt(parts[0], 10)).padStart(2, '0')}:${parts[1].slice(0, 2)}`;
    }
    if (createdAt) {
      const d = new Date(createdAt);
      if (!Number.isNaN(d.getTime())) return nowTime24(d);
    }
    return '';
  }

  function formatDateDisplay(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr.length === 10 ? isoStr + 'T00:00:00' : isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatTime12h(timeStr) {
    if (!timeStr) return '—';
    const parts = String(timeStr).split(':');
    if (parts.length < 2) return timeStr;
    let h = parseInt(parts[0], 10);
    const m = parts[1].slice(0, 2);
    if (Number.isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  function formatDateTimeDisplay(dateStr, timeStr, createdAt) {
    const datePart = formatDateDisplay(dateStr);
    let t24 = extractTime24(timeStr, createdAt);
    if (!t24 && dateStr && String(dateStr).includes('T')) {
      const d = new Date(dateStr);
      if (!Number.isNaN(d.getTime()) && (d.getHours() || d.getMinutes())) {
        t24 = nowTime24(d);
      }
    }
    if (!t24) return datePart;
    return `${datePart} · ${formatTime12h(t24)}`;
  }

  function normalizePhone(phone) {
    return String(phone || '').replace(/\D/g, '');
  }

  function toWhatsAppPhone(phone, fallback) {
    const clean = normalizePhone(phone);
    if (!clean) return fallback || '923000140566';
    if (clean.startsWith('00')) return clean.slice(2);
    if (clean.startsWith('0')) return '92' + clean.slice(1);
    if (clean.length === 10 && clean.startsWith('3')) return '92' + clean;
    return clean;
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || ('post-' + Date.now());
  }

  function estimateReadTime(content) {
    const words = String(content || '').trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(2, Math.round(words / 200));
    return `${mins} min read`;
  }

  function defaultSettings() {
    return {
      clinicName: 'Aesthetic Aura',
      subtitle: 'By Dr. Maryum Qazi',
      tagline: 'Advanced Skin & Laser Clinic',
      phone: '0300 0140566',
      whatsapp: '923000140566',
      email: 'appointments@aestheticauraclinic.pk',
      instagram: 'https://www.instagram.com/drmaryumqazi/',
      instagramHandle: '@drmaryumqazi',
      facebook: 'https://www.facebook.com/',
      address: 'Ground Floor, Shop #1, City Center Plaza, Gate #1, New City Phase 2, Wah Cantt, Punjab 47040',
      shortAddress: 'Shop #1, City Center Plaza, New City Phase 2, Wah Cantt',
      hours: 'Mon – Sat · 11:00 AM – 8:00 PM',
      shipping_fee: 250,
      free_shipping_threshold: 5000,
      bank_account_title: 'Aesthetic Aura Clinic — Dr. Maryum Qazi',
      bank_wallet: '0300 0140566 (JazzCash / Easypaisa / Raast)',
      reminder_template: 'Assalam-o-Alaikum {patient}! This is a gentle visit reminder from {clinic} ({subtitle}) for your {service} appointment on {date} at {time}. Location: {address}. Please reply to confirm or let us know if you need to reschedule.',
      admin_password: 'admin12345',
      action_password: '',
      booking_enabled: true,
      booking_notice: '',
      hero_style: 'exploded',
      hero_bg_image: 'all',
    };
  }

  function defaultBlogs() {
    return [
      {
        id: 1,
        slug: 'understanding-acne-and-post-acne-scarring',
        title: 'Understanding Acne and Post-Acne Scars',
        category: 'Clinical Dermatology',
        author: 'Dr. Maryum Qazi',
        date: '2026-12-18',
        readTime: '3 min read',
        image: 'assets/images/clinic-care.jpg',
        excerpt: 'Why breakouts keep returning after harsh face washes, how doctors treat active acne first, and what actually helps old scars fade.',
        status: 'published',
        content: `Acne confuses a lot of people. Many patients come to our clinic in Wah Cantt after months of scrubs, toothpaste on pimples, or steroid fairness creams. Those quick fixes strip the skin barrier and often make redness worse while doing nothing for the breakout underneath.

## Why Breakouts Keep Returning

Four things drive acne at the same time: extra oil, dead skin cells blocking pores, Cutibacterium acnes bacteria, and swelling inside the pore. If your routine only tries to dry out oil with harsh cleansers, your skin gets irritated and breaks out again within weeks.

Hormones, stress, high-sugar foods, heavy hair oils, and unverified creams can all trigger flare-ups. During your visit at Aesthetic Aura, we look at your current breakouts, medical history, hormone patterns, medicines, and the products you already use before building a plan.

## Treating Active Acne First

Patients often want scar treatments right away while new painful pimples are still coming up. In dermatology, calming active breakouts comes first. Depending on your skin, that may include a gentle cleanser, retinoids, benzoyl peroxide or azelaic acid, a barrier moisturizer, and short doctor-supervised oral medicine when needed.

Once new breakouts settle, light salicylic or mandelic peels and careful extractions clear stubborn blackheads and whiteheads without leaving dark marks behind.

## Marks vs. True Scars

Flat brown or red spots behave very differently from indented scars. Flat brown marks (post-inflammatory hyperpigmentation) fade reliably with daily SPF 50+ sunscreen, azelaic acid, prescription creams, and carefully dosed Q-Switch laser toning.

Indented scars such as rolling, boxcar, or ice-pick marks need new collagen deeper in the skin. At Aesthetic Aura, we often use PRP Face with Microneedling for these scars. Your own platelet-rich plasma speeds healing while controlled microneedling encourages fresh collagen along the scar base with low risk for South Asian skin.

## Give Your Routine Time

Skin heals slowly. Most acne plans take six to twelve weeks before clearing stays steady, and scar texture keeps improving for months after each session. Skipping visits, switching face washes every week, or adding random bleaching creams resets the progress.

We send every acne patient home with written aftercare and follow-up dates so you know what to expect at week four, week eight, and beyond. Hands off pimples, change pillowcases often, and wear non-comedogenic SPF 50+ every morning.`,
      },
      {
        id: 2,
        slug: 'hydrafacial-vs-traditional-facials-skin-barrier',
        title: 'HydraFacial vs. Salon Facials: What Works Better for Your Skin',
        category: 'Facials & Glow',
        author: 'Dr. Maryum Qazi',
        date: '2026-12-12',
        readTime: '3 min read',
        image: 'assets/images/clinic-hero.jpg',
        excerpt: 'How a medical HydraFacial differs from salon steam-and-scrub facials, who it helps most, and how often to book one.',
        status: 'published',
        content: `For years, getting a facial meant heavy steam, gritty scrubs, painful squeezing, and strongly scented creams that left sensitive skin red for days. Salon facials can feel relaxing for an hour, but they often irritate the skin barrier and flare up melasma, rosacea, or acne.

## How a Medical HydraFacial Works

Our Signature HydraFacial uses gentle water-based suction instead of rough scrubs or aggressive squeezing. Each visit moves through four steps: surface cleansing, a mild glycolic-salicylic peel to loosen buildup, painless suction to clear pores, and soothing serums with antioxidants, peptides, and hyaluronic acid.

Because exfoliation and hydration happen at the same time in a liquid stream, pores clear out without scratching or bruising the skin. You can walk straight out to work, a wedding, or a family dinner with no downtime.

## Why the Skin Barrier Matters

Your outer layer of skin (the stratum corneum) holds water in and keeps dust and irritants out. Too much steam weakens tiny surface vessels and dries skin out, while bleach polishes strip away natural lipids. Over time, skin feels tight, stings with moisturizer, and develops patchy dark spots.

A HydraFacial clears oil plugs gently and puts moisture straight back in, so your skin looks bright simply because it is clean and well hydrated.

## Who Gets the Best Results

Most skin types in Wah Cantt handle a HydraFacial well. Oily skin sees cleaner pores and fewer blackheads around the nose and chin. Dry skin feels plumper and smoother right away. If you have active cystic acne or a skin infection, Dr. Maryum Qazi will treat that medically first before doing any facial.

## Before Events and Ongoing Care

One HydraFacial gives a fresh glow that lasts two to four weeks. Monthly visits keep pores clear all year. If you have a wedding or big event coming up, book your first session four to six weeks ahead so we can check how your skin reacts and adjust the serums for your event visit.

For 24 hours afterward, skip saunas, heavy steam, scrubs, and strong acids. Use a gentle ceramide moisturizer at night and broad-spectrum SPF 50+ the next morning.`,
      },
      {
        id: 3,
        slug: 'q-switch-laser-toning-pigmentation-south-asian-skin',
        title: 'Q-Switch Laser Toning for Dark Spots on South Asian Skin',
        category: 'Laser Treatments',
        author: 'Dr. Maryum Qazi',
        date: '2026-12-05',
        readTime: '3 min read',
        image: 'assets/images/clinic-suite.jpg',
        excerpt: 'Why brown skin needs careful laser energy, how Q-Switch Nd:YAG breaks down dark spots safely, and why we log every session.',
        status: 'published',
        content: `Uneven tone, sun spots, freckles, and melasma bring more patients to Aesthetic Aura than almost anything else. In Fitzpatrick skin types III to V, which are common across Pakistan, too much heat from the wrong laser setting can actually make dark spots come back darker.

## How Q-Switch Nd:YAG Works

Q-Switch lasers send very short pulses of light, usually at 1064 nm for safe depth on South Asian skin. Rather than burning or peeling the top layer, the energy breaks tiny pockets of extra pigment into smaller particles that your body gradually clears over the next few weeks.

Healthy skin around the spots stays cool and intact. A visit usually takes 30 to 40 minutes, feels like a light warm prickle, and lets you head right back to your normal day.

## Why We Log Every Setting

Sun spots, acne marks, and deeper melasma sit at different depths, so no two patients need the same energy. At Aesthetic Aura, we record the exact device, session number, energy level in Joules, skin reaction, and doctor notes after every laser visit.

That log lets us step up safely across four to six sessions spaced three to four weeks apart instead of guessing. When oil control and tight pores are goals too, pairing toning with the Black Doll Carbon Laser Peel works well.

## Lasers Still Need Sunscreen

Even a good laser cannot undo strong sun or kitchen heat on its own. Melasma reacts to sunlight, visible light, and heat. For results that stay, we pair clinic sessions with brightening creams (like azelaic acid, niacinamide, or supervised retinoids) and strict daily sunscreen.

## After Your Session

Your face may look slightly pink or feel warm for an hour or two. A soothing centella or ceramide gel calms that fast. There is no sheet peeling or crusting.

For five days afterward, pause strong acids, scrubs, and retinols, stay out of harsh midday sun and direct kitchen heat, and reapply SPF 50+ every three hours when outside. Keep skin moisturized with a gentle, fragrance-free cream between visits.`,
      },
      {
        id: 4,
        slug: 'prp-microneedling-face-and-hair-recovery-guide',
        title: 'PRP Face and Hair Microneedling: Recovery and Aftercare',
        category: 'Skin & Hair Restoration',
        author: 'Dr. Maryum Qazi',
        date: '2026-11-26',
        readTime: '3 min read',
        image: 'assets/images/clinic-care.jpg',
        excerpt: 'How PRP works with microneedling to boost collagen and support hair growth, plus what to expect day by day.',
        status: 'published',
        content: `Platelet-Rich Plasma (PRP) uses your own blood instead of synthetic fillers or strong peeling chemicals. Paired with microneedling, it helps soften acne scars on the face and strengthen thinning hair on the scalp.

## How It Works

We take a small sterile blood sample, much like a routine lab test, and spin it in a medical centrifuge to separate golden plasma rich in growth factors (including PDGF, VEGF, and TGF-beta). Those factors signal repair and fresh collagen.

On the face, a microneedling pen makes tiny controlled channels across the cheeks, forehead, or scarred areas so the PRP absorbs where collagen grows. Over time, fine lines soften, pores look smaller, and indented scars gradually fill in.

On the scalp, PRP with microneedling supports weak hair follicles, slows shedding, and thickens hair shafts, especially when started early alongside proper medical and nutrition checks.

## Day-by-Day Recovery

Right after PRP on your face, your skin will look pink and feel slightly warm or tight, like a mild sunburn. Redness fades sharply within 24 to 48 hours. On days three to five, you may notice light dryness or flaking as fresh skin comes up. Collagen continues building beneath the surface for four to eight weeks.

## First-Week Aftercare

Skip makeup for the first 24 hours and do not pick or scratch healing skin. Pause exfoliating acids, vitamin C serums, retinols, and scrubs for seven days. Avoid heavy workouts, saunas, steam rooms, swimming, and hot baths for 48 to 72 hours. Do not shave the treated area for seven days, and wait at least two weeks before any injectables.

Stay out of direct sun and wear gentle SPF 50+ once your doctor clears you. Use a clean pillowcase for the first two nights and stick to the mild cleanser and soothing gel recommended at your visit. For PRP Hair, wait 12 to 24 hours before washing your scalp and skip styling sprays or hair dye for several days.

Most patients get the best results from three to four sessions spaced four weeks apart, followed by occasional maintenance visits.`,
      },
      {
        id: 5,
        slug: 'daily-sun-protection-and-skin-barrier-health',
        title: 'Why Daily SPF 50+ Matters More Than Any Serum',
        category: 'Barrier & Skincare',
        author: 'Dr. Maryum Qazi',
        date: '2026-11-18',
        readTime: '3 min read',
        image: 'assets/images/clinic-hero.jpg',
        excerpt: 'Why lasers and serums fall short without daily sunscreen, how much to apply with the two-finger rule, and why simple routines work better.',
        status: 'published',
        content: `If you only build one daily habit for healthy skin, make it sunscreen. Still, SPF is the step patients skip most often, even while spending money on lasers and serums.

## UVA, UVB, and Window Light

UVB rays peak at midday and cause burning and surface tanning. UVA rays stay strong from morning to evening, pass through clouds and ordinary window glass, and break down collagen deeper in the skin, triggering melasma and dark spots.

In Pakistan's bright sun, quick errands, walking to your car, and sitting near a window add up fast. Without daily SPF 50+ PA+++ protection, treated pigmentation returns much sooner.

## The Two-Finger Rule

Most people simply put on too little sunscreen. Lab SPF tests use two milligrams per square centimeter of skin. For your face and neck, that comes to roughly two full finger-lengths (about a quarter to half a teaspoon), applied 15 minutes before going out.

Reapply every two to three hours if you stay outdoors, drive, or sit near bright windows. Lightweight hybrid sunscreens with Centella Asiatica and Vitamins C and E sit comfortably on skin with no heavy white cast.

## Keep Your Routine Simple

Online routines push stacking strong acids, scrubs, and serums every night. Most skin does much better with three basics: a gentle cleanser, one treatment product chosen for your actual concern, and a steady moisturizer with SPF every morning.

Once your skin barrier is calm and protected from sun damage, HydraFacials, chemical peels, Q-Switch laser toning, and PRP all heal faster and hold their results longer. If you are not sure which texture fits your skin, drop by Aesthetic Aura in New City Phase 2, Wah Cantt and we will sort out a simple plan with you.`,
      },
    ];
  }

  function defaultServices() {
    const now = new Date().toISOString();
    return [
      {
        id: 1,
        name: 'Signature Hydrafacial',
        department: 'Facials & Glow',
        cost: 8000,
        duration: '45 min',
        image: 'assets/images/treatments/signature-hydrafacial.jpg',
        description: 'Deep pore cleansing, gentle exfoliation, and soothing hydration with no downtime.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 2,
        name: 'PRP Face with Microneedling',
        department: 'Skin Rejuvenation',
        cost: 12000,
        duration: '60 min',
        image: 'assets/images/treatments/prp-face-microneedling.jpg',
        description: 'Your own platelet-rich plasma with microneedling to boost collagen, smooth pores, and soften acne scars.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 3,
        name: 'Acne & Acne Scar Solution',
        department: 'Clinical Dermatology',
        cost: 6000,
        duration: '40 min',
        image: 'assets/images/treatments/acne-scar-solution.jpg',
        description: 'Doctor-planned treatment for active breakouts, excess oil, clogged pores, and post-acne scars.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 4,
        name: 'Pigmentation & Dark Spots Treatment',
        department: 'Clinical Dermatology',
        cost: 7500,
        duration: '45 min',
        image: 'assets/images/treatments/pigmentation-dark-spots.jpg',
        description: 'Safe plans to fade sun spots, melasma, and uneven tone without harsh bleaching.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 5,
        name: 'Q-Switch Laser Toning',
        department: 'Laser Treatments',
        cost: 9000,
        duration: '35 min',
        image: 'assets/images/treatments/q-switch-laser-toning.jpg',
        description: 'Gentle laser toning for stubborn dark spots, dullness, and freckles on South Asian skin.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 6,
        name: 'PRP Hair with Microneedling',
        department: 'Hair Restoration',
        cost: 11000,
        duration: '50 min',
        image: 'assets/images/treatments/prp-hair-microneedling.jpg',
        description: 'Scalp growth-factor therapy to strengthen weak hair roots, slow shedding, and improve thickness.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 7,
        name: 'Black Doll Facial (Carbon Laser)',
        department: 'Laser Treatments',
        cost: 8500,
        duration: '45 min',
        image: 'assets/images/treatments/black-doll-carbon-laser.jpg',
        description: 'Carbon peel with Q-Switch laser to control oil, tighten pores, and smooth skin right away.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 8,
        name: 'Laser Hair Removal',
        department: 'Laser Treatments',
        cost: 10000,
        duration: '45 min',
        image: 'assets/images/treatments/laser-hair-removal.jpg',
        description: 'Diode laser hair removal with settings safe for South Asian skin, tracked at every visit.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 9,
        name: 'BB Glow Brightening Facial',
        department: 'Facials & Glow',
        cost: 9500,
        duration: '50 min',
        image: 'assets/images/treatments/bb-glow-facial.jpg',
        description: 'Gentle serum facial for a soft, even-toned glow.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 10,
        name: 'Whitening Mesotherapy',
        department: 'Skin Rejuvenation',
        cost: 8500,
        duration: '40 min',
        image: 'assets/images/treatments/whitening-mesotherapy.jpg',
        description: 'Light micro-infusion of vitamins, antioxidants, and hyaluronic acid to freshen dull skin.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 11,
        name: 'Chemical Peeling',
        department: 'Clinical Dermatology',
        cost: 6500,
        duration: '30 min',
        image: 'assets/images/treatments/chemical-peeling.jpg',
        description: 'AHA, BHA, or TCA peels chosen for your skin to clear pores and fade marks.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 12,
        name: 'Botox & Dermal Fillers',
        department: 'Injectables',
        cost: 28000,
        duration: '45 min',
        image: 'assets/images/treatments/botox-dermal-fillers.jpg',
        description: 'Natural, subtle treatments by Dr. Maryum Qazi to soften lines and keep your normal look.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 13,
        name: 'IV Glowing Drips',
        department: 'Skin Rejuvenation',
        cost: 12000,
        duration: '45 min',
        image: 'assets/images/treatments/iv-glowing-drips.jpg',
        description: 'Doctor-supervised vitamin and antioxidant drips for hydration and healthy-looking skin.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 14,
        name: 'Eye Booster & Fat-Dissolving Injections',
        department: 'Injectables',
        cost: 15000,
        duration: '40 min',
        image: 'assets/images/treatments/eye-booster-fat-dissolving.jpg',
        description: 'Under-eye treatments for dark circles and fine lines, or targeted fat-dissolving injections.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
    ];
  }

  function defaultDoctors() {
    const now = new Date().toISOString();
    return [
      {
        id: 1,
        name: 'Dr. Maryum Qazi',
        department: 'Dermatology & Aesthetics',
        specialization: 'Clinical Dermatologist (PGDIP Ireland) & Aesthetic Physician (AACME / UK)',
        mobile: '0300 0140566',
        visit_fee: 2000,
        status: 'active',
        created_at: now,
      },
    ];
  }

  function defaultProducts() {
    const now = new Date().toISOString();
    return [
      {
        "id": 1,
        "slug": "soleil-defence-sunscreen",
        "name": "Soleil De'fence Sunscreen SPF 50 PA+++",
        "category": "Sun Protection",
        "product_type": "simple",
        "variants": [],
        "size": "50 ml",
        "price": 2360,
        "compare_price": 2950,
        "stock": 25,
        "badge": "Best Seller",
        "image": "assets/images/shop/skintuition/soleil-defence-sunscreen-1.jpg",
        "images": [
          "assets/images/shop/skintuition/soleil-defence-sunscreen-1.jpg",
          "assets/images/shop/skintuition/soleil-defence-sunscreen-2.jpg",
          "assets/images/shop/skintuition/soleil-defence-sunscreen-3.jpg",
          "assets/images/shop/skintuition/soleil-defence-sunscreen-4.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-4.jpg"
        ],
        "skin_type": "All Skin Types · Acne-Prone Safe",
        "tags": [
          "AcneProneSkin",
          "BlackheadsBeGone",
          "ClearSkinJourney",
          "DullSkinFix",
          "PoreMinimizer",
          "FadeDarkSpots",
          "AntiAcne",
          "SkinTexture",
          "Clear skin journey",
          "Daily sunscreen",
          "Glass skingoals",
          "Healthy skin",
          "Hybrid sunscreen",
          "Lightweight sunscreen",
          "No White cast",
          "Spf 50",
          "Sunscreen",
          "Broad Spectrum",
          "Daily Essentials",
          "Acne-Prone Safe"
        ],
        "short_desc": "Lightweight hybrid SPF 50 PA+++ sunscreen with Centella Asiatica, Vitamins C & E, and no white cast.",
        "description": "A daily broad-spectrum sunscreen using both chemical and mineral UV filters, plus Centella Asiatica, Allantoin, Panthenol, and Vitamins C & E. It absorbs fast, feels light, and leaves no white cast.",
        "ingredients": "Zinc Oxide, Titanium Dioxide, Ethylhexyl Methoxycinnamate, Ethylhexyl Salicylate, Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine, Diethylamino Hydroxybenzoyl Hexyl Benzoate, Centella Asiatica, Rhodiola Rosea, Allantoin, Vitamin C (3-O-Ethyl Ascorbic Acid), Vitamin E, Squalane, Panthenol.",
        "how_to_use": "Apply generously 15 minutes before sun exposure. Reapply every 2 hours or after swimming or sweating.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 2,
        "slug": "spotless-glow-serum",
        "name": "Spotless Glow Serum",
        "category": "Serums",
        "product_type": "simple",
        "variants": [],
        "size": "30 ml",
        "price": 1935,
        "compare_price": 2150,
        "stock": 22,
        "badge": "Top Selling",
        "image": "assets/images/shop/skintuition/untitled-21oct-00-48-1.jpg",
        "images": [
          "assets/images/shop/skintuition/untitled-21oct-00-48-1.jpg",
          "assets/images/shop/skintuition/untitled-21oct-00-48-2.jpg",
          "assets/images/shop/skintuition/untitled-21oct-00-48-3.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-4.jpg"
        ],
        "skin_type": "Oily, Blemish-Prone & Uneven Tone",
        "tags": [
          "antiblemishes",
          "brightens",
          "hydating",
          "Niacinamide",
          "porerefining",
          "Niacinamide 10%",
          "Zinc 1%",
          "Dark Spots",
          "Oil Control",
          "Pore Refining",
          "Glow Essentials"
        ],
        "short_desc": "Niacinamide 10%, Zinc PCA 1%, and Hyaluronic Acid serum for dark spots, oil control, and smaller-looking pores.",
        "description": "A light, water-based serum with 10% Niacinamide, 1% Zinc PCA, and Hyaluronic Acid. It helps fade acne marks, cut down oil, calm redness, and smooth pores without feeling sticky.",
        "ingredients": "Aqua (Purified Water), Niacinamide (10%), Zinc PCA (1%), Glycerin, Glycosaminoglycans, Camellia Sinensis Leaf Extract (Green Tea), Aloe Barbadensis Leaf Extract, PEG-12 Dimethicone, Phenoxyethanol.",
        "how_to_use": "Apply a few drops to clean skin morning and evening before moisturizer or sunscreen.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 3,
        "slug": "ceramide-peptide-barrier-repair-cream",
        "name": "Ceramide + Peptide Barrier Repair Cream",
        "category": "Barrier Care",
        "product_type": "simple",
        "variants": [],
        "size": "50 ml",
        "price": 1935,
        "compare_price": 2150,
        "stock": 20,
        "badge": "Clinic Choice",
        "image": "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-1.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-2.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-3.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-4.jpg"
        ],
        "skin_type": "Sensitive, Dry & Post-Procedure Skin",
        "tags": [
          "Barrier repair cream",
          "Ceramide cream",
          "Ceramide moisturizer",
          "Peptide cream",
          "Skin barrier repair",
          "Barrier Repair",
          "Peptides",
          "Post-Procedure",
          "Sensitive Skin",
          "Daily Essentials"
        ],
        "short_desc": "Ceramide (NP, AP, EOP), peptide, and panthenol cream to calm and repair damaged skin barriers.",
        "description": "Made with ceramides (NP, AP, EOP), cholesterol, phytosphingosine, peptides, niacinamide, and panthenol. It calms redness, holds in moisture, and helps skin recover after peels, lasers, microneedling, or strong actives.",
        "ingredients": "Ceramide NP, Ceramide AP, Ceramide EOP, Cholesterol, Phytosphingosine, Palmitoyl Tripeptide-1, Palmitoyl Tetrapeptide-7, Niacinamide, Panthenol, Allantoin, Sodium Hyaluronate, Tocopherol (Vitamin E).",
        "how_to_use": "Apply a small amount onto clean skin morning and night as the final moisturizing step of your routine.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 4,
        "slug": "aura-clarifying-sa-cleanser",
        "name": "Aura Clarifying SA Cleanser",
        "category": "Cleansers",
        "product_type": "simple",
        "variants": [],
        "size": "120 g",
        "price": 2385,
        "compare_price": 2650,
        "stock": 24,
        "badge": "Best Seller",
        "image": "assets/images/shop/skintuition/aura-clarifying-sa-cleanser-1.jpg",
        "images": [
          "assets/images/shop/skintuition/aura-clarifying-sa-cleanser-1.jpg",
          "assets/images/shop/skintuition/aura-clarifying-sa-cleanser-2.jpg",
          "assets/images/shop/skintuition/aura-clarifying-sa-cleanser-3.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-4.jpg"
        ],
        "skin_type": "Oily, Combination & Acne-Prone Skin",
        "tags": [
          "Salicylic Acid 2%",
          "Acne Care",
          "Deep Pore Cleansing",
          "Blackheads",
          "Oil Control",
          "Daily Essentials"
        ],
        "short_desc": "2% Salicylic Acid gel cleanser with bamboo, green tea, amino acids, and Vitamins C & E.",
        "description": "A gentle gel wash with 2% salicylic acid, green tea, bamboo extract, amino acids, and Vitamins C & E. It clears blackheads and whiteheads and keeps oil down without leaving skin tight or dry.",
        "ingredients": "Salicylic Acid (2%), Camellia Sinensis Leaf Extract (Green Tea), Phyllostachys Bambusoides Extract (Bamboo), Red Algae Extract, Amino Acid Complex, Ascorbyl Palmitate (Vitamin C), Tocopheryl Acetate (Vitamin E), Glycerin.",
        "how_to_use": "Wet face, massage a pea-sized amount gently for 1–2 minutes, rinse thoroughly, and follow with moisturizer.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 5,
        "slug": "signature-skincare-set",
        "name": "Signature Skincare Set",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "4-Piece Set",
        "price": 7920,
        "compare_price": 9900,
        "stock": 15,
        "badge": "Save 20%",
        "image": "assets/images/shop/skintuition/skintuition-signature-set-1.jpg",
        "images": [
          "assets/images/shop/skintuition/skintuition-signature-set-1.jpg"
        ],
        "skin_type": "Acne-Prone, Oily & Sensitive Skin",
        "tags": [
          "Complete Routine",
          "4-Piece Kit",
          "Acne Care",
          "Barrier Care",
          "Glow Essentials",
          "Sets & Duos"
        ],
        "short_desc": "4-step starter kit: Aura SA Cleanser, Spotless Glow Serum, Ceramide Barrier Cream & Soleil Defense SPF 50.",
        "description": "A full 4-step routine in one box: Aura Clarifying SA Cleanser, Spotless Glow Serum, Ceramide + Peptide Barrier Repair Cream, and Soleil Defense Sunscreen SPF 50 PA+++.",
        "ingredients": "Includes 2% Salicylic Acid Cleanser, 10% Niacinamide + 1% Zinc Serum, Ceramide + Peptide Barrier Cream, and Hybrid SPF 50 PA+++ Sunscreen.",
        "how_to_use": "AM: Cleanser → Serum → Ceramide Cream → Sunscreen. PM: Cleanser → Serum → Ceramide Cream.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 6,
        "slug": "acne-control-trio",
        "name": "Acne Control Trio",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "3-Piece Set",
        "price": 6590,
        "compare_price": 7750,
        "stock": 16,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/acne-control-trio-1.jpg",
        "images": [
          "assets/images/shop/skintuition/acne-control-trio-1.jpg"
        ],
        "skin_type": "Acne-Prone, Oily & Blemish-Prone",
        "tags": [
          "Acne Control",
          "3-Piece Trio",
          "Oil Control",
          "Clear Skin",
          "Sets & Duos"
        ],
        "short_desc": "3-step routine: Aura SA Cleanser, Spotless Glow Serum & Soleil Defense SPF 50 PA+++.",
        "description": "A simple 3-step set for oily, acne-prone, and sensitive skin. Targets breakouts, oil, blackheads, and sun damage without steroids or harsh bleaching.",
        "ingredients": "Includes Aura Clarifying SA Cleanser (120 g), Spotless Glow Serum (30 ml), and Soleil Defense Sunscreen SPF 50 PA+++ (50 ml).",
        "how_to_use": "Cleanse with Aura SA Cleanser, apply Spotless Glow Serum, and finish with Soleil Defense Sunscreen every morning.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 7,
        "slug": "glow-duo",
        "name": "Glow Duo",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2-Piece Duo",
        "price": 4080,
        "compare_price": 4800,
        "stock": 18,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/untitled-9apr-00-39-1.jpg",
        "images": [
          "assets/images/shop/skintuition/untitled-9apr-00-39-1.jpg"
        ],
        "skin_type": "Oily, Combination & Dull Skin",
        "tags": [
          "AcneProneSkin",
          "BlackheadsBeGone",
          "ClearSkinJourney",
          "DullSkinFix",
          "PoreMinimizer",
          "FadeDarkSpots",
          "AntiAcne",
          "SkinTexture",
          "Glow Duo",
          "Brightening",
          "Acne Care",
          "Pore Minimizer",
          "Sets & Duos"
        ],
        "short_desc": "Pairs Aura SA Cleanser (2% Salicylic Acid) with Spotless Glow Serum (10% Niacinamide).",
        "description": "A two-step pack made for acne, blackheads, large pores, and dull skin while keeping hydration steady and evening out skin tone.",
        "ingredients": "Includes Aura Clarifying SA Cleanser (120 g) and Spotless Glow Serum (30 ml).",
        "how_to_use": "Cleanse with Aura SA Cleanser morning and evening, then apply a few drops of Spotless Glow Serum before moisturizer.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 8,
        "slug": "spf-stock-up-duo",
        "name": "SPF Stock-Up Duo",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2 × 50 ml",
        "price": 4690,
        "compare_price": 5900,
        "stock": 18,
        "badge": "Value Duo",
        "image": "assets/images/shop/skintuition/spf-stock-up-duo-1.jpg",
        "images": [
          "assets/images/shop/skintuition/spf-stock-up-duo-1.jpg"
        ],
        "skin_type": "All Skin Types · Acne-Prone Safe",
        "tags": [
          "SPF 50",
          "Sun Protection",
          "Value Duo",
          "No White Cast",
          "Sets & Duos"
        ],
        "short_desc": "Two full-size Soleil Defense SPF 50 PA+++ sunscreens for daily use and savings.",
        "description": "Two full-size 50 ml tubes of Soleil Defense Sunscreen SPF 50 PA+++ with Centella Asiatica, Vitamins C & E, squalane, and no white cast.",
        "ingredients": "2× Soleil Defense Sunscreen SPF 50 PA+++ (50 ml each). Hybrid UVA/UVB filters with Centella, Vitamin C, Vitamin E, Squalane & Panthenol.",
        "how_to_use": "Apply generously 15 minutes before sun exposure and reapply every 2 hours.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 9,
        "slug": "ceramide-duo-pack",
        "name": "Ceramide Duo Pack",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2 × 50 ml",
        "price": 3650,
        "compare_price": 4300,
        "stock": 16,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/ceramide-duo-pack-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-duo-pack-1.jpg"
        ],
        "skin_type": "Sensitive, Dry & Damaged Barrier",
        "tags": [
          "Barrier Care",
          "Ceramide Cream",
          "Value Duo",
          "Post-Procedure",
          "Sets & Duos"
        ],
        "short_desc": "Two full-size Ceramide + Peptide Barrier Repair Creams for calm, hydrated skin.",
        "description": "Two full-size tubes of our barrier repair cream with ceramides (NP, AP, EOP), cholesterol, peptides, niacinamide, and panthenol. Good for sensitive or post-procedure skin.",
        "ingredients": "2× Ceramide + Peptide Barrier Repair Cream (50 ml each).",
        "how_to_use": "Apply a small amount onto clean skin morning and night as your final moisturizing step.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 10,
        "slug": "aura-duo-pack",
        "name": "Aura Duo Pack",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2 × 120 g",
        "price": 4490,
        "compare_price": 5300,
        "stock": 16,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/aura-duo-pack-1.jpg",
        "images": [
          "assets/images/shop/skintuition/aura-duo-pack-1.jpg"
        ],
        "skin_type": "Oily, Combination & Acne-Prone Skin",
        "tags": [
          "Acne Care",
          "Salicylic Acid",
          "Value Duo",
          "Cleansers",
          "Sets & Duos"
        ],
        "short_desc": "Two Aura Clarifying SA Cleansers (2% Salicylic Acid) for daily pore clearing and oil control.",
        "description": "Two full-size 120 g Aura Clarifying SA Cleansers with 2% salicylic acid, green tea, bamboo extract, amino acids, and Vitamins C & E to help stop breakouts without drying out your skin.",
        "ingredients": "2× Aura Clarifying SA Cleanser (120 g each).",
        "how_to_use": "Massage a pea-sized amount on wet skin for 1–2 minutes, then rinse and moisturize.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 11,
        "slug": "spotless-glow-bundle",
        "name": "Spotless Glow Bundle",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2 × 30 ml",
        "price": 3655,
        "compare_price": 4300,
        "stock": 16,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/untitled-16oct-19-09-1.jpg",
        "images": [
          "assets/images/shop/skintuition/untitled-16oct-19-09-1.jpg"
        ],
        "skin_type": "All Skin Types · Uneven Tone & Oil",
        "tags": [
          "Glow Essentials",
          "Niacinamide 10%",
          "Dark Spots",
          "Bundle",
          "Sets & Duos"
        ],
        "short_desc": "Two bottles of Spotless Glow Serum (10% Niacinamide + 1% Zinc + Hyaluronic Acid).",
        "description": "Two 30 ml bottles of our popular brightening serum with 10% Niacinamide, 1% Zinc PCA, and Hyaluronic Acid to fade dark spots, cut oil, and calm redness.",
        "ingredients": "2× Spotless Glow Serum (30 ml each). Niacinamide (10%), Zinc PCA (1%), Hyaluronic Acid, Green Tea & Aloe Vera extracts.",
        "how_to_use": "Apply a few drops morning and evening before heavier creams.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 12,
        "slug": "soleil-defence-spf-50-travel-mini-10ml",
        "name": "Soleil Defence SPF 50 – Travel Mini",
        "category": "Minis & Travel",
        "product_type": "simple",
        "variants": [],
        "size": "10 ml",
        "price": 390,
        "compare_price": 0,
        "stock": 30,
        "badge": "Travel Mini",
        "image": "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-1.jpg",
        "images": [
          "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-1.jpg",
          "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-2.jpg",
          "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-3.jpg",
          "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-4.jpg"
        ],
        "skin_type": "All Skin Types · On-the-Go",
        "tags": [
          "Travel Mini",
          "SPF 50",
          "Sun Protection",
          "Trial Size"
        ],
        "short_desc": "Pocket-sized 10 ml tube of our lightweight SPF 50 PA+++ sunscreen with Centella & Vitamins C & E.",
        "description": "Our everyday sunscreen in a 10 ml travel tube. Light, non-greasy, and easy to carry in a handbag for touch-ups, trips, or trying it out first.",
        "ingredients": "Hybrid UVA/UVB Filters, Centella Asiatica, Vitamin C, Vitamin E, Squalane, Panthenol.",
        "how_to_use": "Apply evenly 15 minutes before sun exposure and reapply every 2 hours on the go.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 13,
        "slug": "ceramide-peptide-cream-mini",
        "name": "Ceramide + Peptide Cream Mini",
        "category": "Minis & Travel",
        "product_type": "simple",
        "variants": [],
        "size": "Travel Mini",
        "price": 190,
        "compare_price": 0,
        "stock": 30,
        "badge": "Trial Size",
        "image": "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg"
        ],
        "skin_type": "Sensitive & Irritation-Prone Skin",
        "tags": [
          "hydating",
          "Barrier repair cream",
          "Ceramide cream",
          "Ceramide moisturizer",
          "Clear skin journey",
          "Healthy skin",
          "Peptide cream",
          "Skin barrier repair",
          "Travel Mini",
          "Barrier Repair",
          "Ceramide",
          "Peptide",
          "Trial Size"
        ],
        "short_desc": "Trial and travel mini of our Ceramide + Peptide Barrier Repair Cream for South Asian skin.",
        "description": "A healthy skin barrier matters, especially on brown skin that marks easily after irritation. This small size lets you test ceramides and peptides on your skin before buying the full jar.",
        "ingredients": "Ceramide NP, AP, EOP, Cholesterol, Palmitoyl Tripeptide-1, Palmitoyl Tetrapeptide-7, Niacinamide, Panthenol.",
        "how_to_use": "Apply a small amount to clean skin morning and night for 5–7 days to evaluate tolerance.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 14,
        "slug": "spotless-glow-serum-mini",
        "name": "Spotless Glow Serum Mini",
        "category": "Minis & Travel",
        "product_type": "simple",
        "variants": [],
        "size": "Travel Mini",
        "price": 190,
        "compare_price": 0,
        "stock": 30,
        "badge": "Trial Size",
        "image": "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg"
        ],
        "skin_type": "Oily, Dark Spots & Uneven Tone",
        "tags": [
          "Travel Mini",
          "Niacinamide",
          "Dark Spots",
          "Trial Size"
        ],
        "short_desc": "Trial mini of Spotless Glow Serum (10% Niacinamide + Zinc) to test before buying full size.",
        "description": "Dark spots and uneven tone are very common on South Asian skin. Spotless Glow pairs 10% niacinamide with zinc to even out tone, smooth pores, and control oil gently.",
        "ingredients": "Niacinamide (10%), Zinc PCA (1%), Hyaluronic Acid, Green Tea Extract, Aloe Vera Extract.",
        "how_to_use": "Apply a few drops onto clean skin morning and evening before moisturizer.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 15,
        "slug": "aura-sa-cleanser-mini",
        "name": "Aura SA Cleanser Mini",
        "category": "Minis & Travel",
        "product_type": "simple",
        "variants": [],
        "size": "Travel Mini",
        "price": 190,
        "compare_price": 0,
        "stock": 30,
        "badge": "Trial Size",
        "image": "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg"
        ],
        "skin_type": "Oily & Acne-Prone Skin",
        "tags": [
          "AcneProneSkin",
          "BlackheadsBeGone",
          "ClearSkinJourney",
          "DullSkinFix",
          "PoreMinimizer",
          "FadeDarkSpots",
          "AntiAcne",
          "SkinTexture",
          "Travel Mini",
          "Salicylic Acid",
          "Acne Care",
          "Trial Size"
        ],
        "short_desc": "Trial mini of our 2% Salicylic Acid cleanser that clears pores without drying skin.",
        "description": "A salicylic acid wash that clears pores and excess oil without leaving skin tight. Try the mini first, then move up to the full size once you know it suits you.",
        "ingredients": "Salicylic Acid (2%), Green Tea Extract, Bamboo Extract, Amino Acids, Vitamins C & E.",
        "how_to_use": "Massage a small amount on damp skin for 1–2 minutes, then rinse thoroughly.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
    ];
  }

  function defaultOrders() {
    const today = todayISO();
    const yesterday = offsetDateISO(-1);
    const now = new Date().toISOString();
    return [
      {
        id: 1,
        order_number: 'ORD-2612-101',
        customer_name: 'Sadia Nawaz',
        customer_phone: '0321 8845120',
        email: 'sadia.nawaz@example.com',
        city: 'Wah Cantt',
        address: 'House 14-B, Street 6, New City Phase 2, Wah Cantt',
        notes: 'Call reception before delivery please.',
        items: [
          { product_id: 1, name: "Soleil De'fence Sunscreen SPF 50 PA+++", price: 2360, quantity: 1, image: 'assets/images/shop/skintuition/soleil-defence-sunscreen-1.jpg', size: '50 ml' },
          { product_id: 3, name: 'Vitamin C 15% + Ferulic Radiance Serum', price: 3200, quantity: 1, image: 'assets/images/clinic-care.jpg', size: '30 ml' },
        ],
        subtotal: 5650,
        shipping: 0,
        total: 5650,
        payment_method: 'Online',
        status: 'confirmed',
        date: today,
        time: '13:15',
        created_at: now,
      },
      {
        id: 2,
        order_number: 'ORD-2612-102',
        customer_name: 'Zainab Waheed',
        customer_phone: '0334 6109245',
        email: '',
        city: 'Islamabad',
        address: 'Apartment 4, Sector F-10/3, Islamabad',
        notes: 'Deliver after 2 PM.',
        items: [
          { product_id: 2, name: 'Barrier Repair Ceramide Moisturizer', price: 2800, quantity: 1, image: 'assets/images/clinic-hero.jpg', size: '50 ml' },
          { product_id: 6, name: 'Post-Laser Centella Soothing Gel', price: 1950, quantity: 1, image: 'assets/images/clinic-suite.jpg', size: '100 ml' },
        ],
        subtotal: 4750,
        shipping: 250,
        total: 5000,
        payment_method: 'COD',
        status: 'delivered',
        date: yesterday,
        time: '16:40',
        created_at: now,
      },
    ];
  }

  function defaultReviews() {
    const now = Date.now();
    return [
      {
        id: 1,
        name: 'Sadia Nawaz',
        email: 'sadia.nawaz@example.com',
        type: 'product',
        target: "Soleil De'fence Sunscreen SPF 50 PA+++",
        rating: 5,
        comment: 'Zero white cast even in humid Wah Cantt summers. Absorbs cleanly under light makeup and never triggers breakouts.',
        date: offsetDateISO(-2),
        status: 'approved',
        created_at: new Date(now - 2 * 86400000).toISOString(),
      },
      {
        id: 2,
        name: 'Ayesha Tariq',
        email: 'ayesha.tariq@example.com',
        type: 'service',
        target: 'Signature Hydrafacial',
        rating: 5,
        comment: 'My skin looked calm, deeply hydrated, and glowing immediately after the session with Dr. Maryum Qazi. Completely different from salon facials.',
        date: offsetDateISO(-5),
        status: 'approved',
        created_at: new Date(now - 5 * 86400000).toISOString(),
      },
      {
        id: 3,
        name: 'Zainab Waheed',
        email: 'zainab.waheed@example.com',
        type: 'product',
        target: 'Barrier Repair Ceramide Moisturizer',
        rating: 5,
        comment: 'Saved my dry skin after retinoid irritation within a week. Sealed clinic packaging arrived quickly in Islamabad.',
        date: offsetDateISO(-8),
        status: 'approved',
        created_at: new Date(now - 8 * 86400000).toISOString(),
      },
      {
        id: 4,
        name: 'Hina Kamran',
        email: 'hina.kamran@example.com',
        type: 'service',
        target: 'Q-Switch Laser Toning',
        rating: 5,
        comment: 'Very gentle calibration for South Asian skin. After 2 sessions my sun spots and dullness have faded noticeably with zero redness.',
        date: offsetDateISO(-12),
        status: 'approved',
        created_at: new Date(now - 12 * 86400000).toISOString(),
      },
      {
        id: 5,
        name: 'Usman Farooq',
        email: 'usman.farooq@example.com',
        type: 'service',
        target: 'PRP Hair with Microneedling',
        rating: 4,
        comment: 'Clean sterile room and clear guidance from Dr. Maryum Qazi. Shedding has reduced nicely after my first two sessions.',
        date: offsetDateISO(-16),
        status: 'approved',
        created_at: new Date(now - 16 * 86400000).toISOString(),
      },
    ];
  }

  function createSeedState() {
    const today = todayISO();
    const inTwoDays = offsetDateISO(2);
    const now = new Date().toISOString();
    return {
      version: 13,
      updatedAt: now,
      nextIds: {
        patients: 4,
        doctors: 2,
        services: 15,
        appointments: 4,
        sessions: 3,
        products: 16,
        orders: 3,
        invoices: 3,
        employees: 3,
        expenses: 3,
        attendance: 3,
        blogs: 6,
        reviews: 6,
      },
      settings: defaultSettings(),
      doctors: defaultDoctors(),
      services: defaultServices(),
      products: defaultProducts(),
      orders: defaultOrders(),
      blogs: defaultBlogs(),
      reviews: defaultReviews(),
      expense_categories: ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'],
      employee_roles: ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'],
      product_categories: ['Sun Protection', 'Serums', 'Barrier Care', 'Cleansers', 'Sets & Duos', 'Minis & Travel'],
      service_departments: ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin Rejuvenation', 'Hair Restoration', 'Injectables'],
      blog_categories: ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin & Hair Restoration', 'Barrier & Skincare', 'Injectables'],
      patients: [
        {
          id: 1,
          name: 'Ayesha Tariq',
          age: 28,
          phone: '0321 5541290',
          email: '',
          address: 'New City Phase 2, Wah Cantt',
          blood_group: 'B+',
          weight: 56,
          allergies: 'None reported',
          chronic_diseases: 'None',
          medical_history: 'Mild post-acne pigmentation on cheeks.',
          laser: 'Q-Switch',
          session: 'Session 2',
          created_at: now,
        },
        {
          id: 2,
          name: 'Hina Kamran',
          age: 34,
          phone: '0333 9812045',
          email: '',
          address: 'Lalarukh, Wah Cantt',
          blood_group: 'O+',
          weight: 61,
          allergies: 'None',
          chronic_diseases: 'None',
          medical_history: 'PRP Face with Microneedling maintenance.',
          laser: 'Diode',
          session: 'Session 3',
          created_at: now,
        },
        {
          id: 3,
          name: 'Usman Farooq',
          age: 31,
          phone: '0301 7742319',
          email: '',
          address: 'Basti, Wah Cantt',
          blood_group: 'A+',
          weight: 74,
          allergies: 'None',
          chronic_diseases: 'None',
          medical_history: 'Androgenetic hair thinning — PRP Hair protocol.',
          laser: '',
          session: 'Session 1',
          created_at: now,
        },
      ],
      appointments: [
        {
          id: 1,
          booking_ref: 'AA-1001',
          patient_id: 1,
          patient_name: 'Ayesha Tariq',
          patient_phone: '0321 5541290',
          doctor_id: 1,
          service_name: 'Signature Hydrafacial',
          date: today,
          time: '14:00',
          reminder_date: today,
          reminder_time: '13:30',
          reminder_notified: false,
          reason: 'Signature Hydrafacial — follow-up glow session',
          status: 'confirmed',
          source: 'website',
          created_at: now,
        },
        {
          id: 2,
          booking_ref: 'AA-1002',
          patient_id: 2,
          patient_name: 'Hina Kamran',
          patient_phone: '0333 9812045',
          doctor_id: 1,
          service_name: 'PRP Face with Microneedling',
          date: today,
          time: '16:30',
          reminder_date: today,
          reminder_time: '16:00',
          reminder_notified: false,
          reason: 'PRP Face with Microneedling — Session 3',
          status: 'pending',
          source: 'clinic',
          created_at: now,
        },
        {
          id: 3,
          booking_ref: 'AA-1003',
          patient_id: 3,
          patient_name: 'Usman Farooq',
          patient_phone: '0301 7742319',
          doctor_id: 1,
          service_name: 'PRP Hair with Microneedling',
          date: inTwoDays,
          time: '12:00',
          reminder_date: inTwoDays,
          reminder_time: '11:30',
          reminder_notified: false,
          reason: 'PRP Hair with Microneedling — Session 2',
          status: 'confirmed',
          source: 'website',
          created_at: now,
        },
      ],
      sessions: [
        {
          id: 1,
          patient_id: 1,
          doctor_id: 1,
          date: today,
          service_name: 'Q-Switch Laser Toning',
          description: 'Q-Switch laser toning full face. Mild redness settles in about 2 hours.',
          products: "Soleil De'fence Sunscreen SPF 50 PA+++, Ceramide + Peptide Barrier Repair Cream",
          advices: 'Avoid direct sun for 48 hours. Apply SPF every 3 hours. Pause strong creams for 5 days.',
          diseases: 'Dark spots & uneven tone',
          laser: 'Q-Switch Nd:YAG 1064nm',
          session: 'Session 2 of 4',
          energy: 20,
          created_at: now,
        },
        {
          id: 2,
          patient_id: 2,
          doctor_id: 1,
          date: today,
          service_name: 'PRP Face with Microneedling',
          description: 'PRP Face with Microneedling (1.0mm cheek depth, 0.5mm forehead). Skin handled it well.',
          products: 'Post-Laser Centella Soothing Gel',
          advices: 'No makeup for 24h, skip acids/retinol for 7 days, avoid heavy workouts, wear SPF 50+.',
          diseases: 'Acne scars & rough texture',
          laser: 'Dermapen Microneedling',
          session: 'Session 2 of 3',
          energy: 0,
          created_at: now,
        },
      ],
      invoices: [
        {
          id: 1,
          invoice_number: 'INV-1001',
          patient_id: 1,
          patient_name: 'Ayesha Tariq',
          date: today,
          time: '11:45',
          subtotal: 11450,
          item_discount: 450,
          discount: 0,
          total: 11000,
          payment_method: 'Cash',
          cash_amount: 11000,
          online_amount: 0,
          address: 'New City Phase 2, Wah Cantt',
          status: 'paid',
          items: [
            { type: 'service', ref_id: 5, name: 'Q-Switch Laser Toning', quantity: 1, price: 9000, discount: 450 },
            { type: 'product', ref_id: 1, name: "Soleil De'fence Sunscreen SPF 50 PA+++", quantity: 1, price: 2360, discount: 0 },
          ],
          created_at: now,
        },
        {
          id: 2,
          invoice_number: 'INV-1002',
          patient_id: 2,
          patient_name: 'Hina Kamran',
          date: today,
          time: '15:20',
          subtotal: 14000,
          item_discount: 1000,
          discount: 0,
          total: 13000,
          payment_method: 'Online',
          cash_amount: 0,
          online_amount: 13000,
          address: 'Lalarukh, Wah Cantt',
          status: 'paid',
          items: [
            { type: 'doctor', ref_id: 1, name: 'Dr. Maryum Qazi (Consultation)', quantity: 1, price: 2000, discount: 0 },
            { type: 'service', ref_id: 2, name: 'PRP Face with Microneedling', quantity: 1, price: 12000, discount: 1000 },
          ],
          created_at: now,
        },
      ],
      employees: [
        { id: 1, name: 'Sana Malik', role: 'Receptionist', phone: '0314 5520191', salary: 35000, status: 'active', created_at: now },
        { id: 2, name: 'Nadia Hussain', role: 'Laser Technician', phone: '0315 8821044', salary: 45000, status: 'active', created_at: now },
      ],
      attendance: [
        { id: 1, employee_id: 1, date: today, status: 'Present', created_at: now },
        { id: 2, employee_id: 2, date: today, status: 'Present', created_at: now },
      ],
      expenses: [
        { id: 1, title: 'Medical Consumables & PRP Kits', amount: 18500, category: 'Supplies', date: today, time: '10:30', created_at: now },
        { id: 2, title: 'Clinic Electricity & Utility Bill', amount: 14200, category: 'Utility', date: today, time: '12:10', created_at: now },
      ],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          let migrated = false;
          parsed.settings = Object.assign(defaultSettings(), parsed.settings || {});
          parsed.nextIds = Object.assign(
            { patients: 1, doctors: 1, services: 1, appointments: 1, sessions: 1, products: 11, orders: 3, invoices: 1, employees: 1, expenses: 1, attendance: 1, blogs: 6 },
            parsed.nextIds || {}
          );
          ['patients', 'doctors', 'services', 'appointments', 'sessions', 'products', 'invoices', 'employees', 'expenses', 'attendance'].forEach(function (k) {
            if (!Array.isArray(parsed[k])) parsed[k] = [];
          });
          // Seamlessly migrate existing v1 localStorage users by seeding the 5 clinic blog posts once
          if (!Array.isArray(parsed.blogs)) {
            parsed.blogs = defaultBlogs();
            parsed.nextIds.blogs = 6;
            migrated = true;
          }
          // Seamlessly migrate v1/v2 users to full e-commerce skincare catalog (10 products) + orders
          if (!Array.isArray(parsed.orders)) {
            parsed.orders = defaultOrders();
            parsed.nextIds.orders = 3;
            migrated = true;
          }
          if ((parsed.version || 1) < 3) {
            const richDefaults = defaultProducts();
            const existingById = {};
            parsed.products.forEach(function (p) { existingById[Number(p.id)] = p; });
            richDefaults.forEach(function (defProd) {
              const ex = existingById[defProd.id];
              if (!ex) {
                parsed.products.push(defProd);
              } else if (!ex.slug || !ex.image || !ex.short_desc) {
                Object.assign(ex, defProd, {
                  stock: ex.stock !== undefined ? ex.stock : defProd.stock,
                  price: ex.price !== undefined ? ex.price : defProd.price,
                });
              }
            });
            parsed.products.forEach(function (p) {
              if (!p.slug) p.slug = slugify(p.name);
              if (!p.image) p.image = 'assets/images/clinic-care.jpg';
              if (p.showOnWeb === undefined) p.showOnWeb = true;
            });
            parsed.nextIds.products = Math.max(Number(parsed.nextIds.products || 1), parsed.products.length + 1, 11);
            parsed.version = 3;
            migrated = true;
          }
          // Seamlessly upgrade v3 users to v4 multi-image product studio galleries
          if ((parsed.version || 1) < 4) {
            const studioDefaults = defaultProducts();
            const defById = {};
            studioDefaults.forEach(function (d) { defById[d.id] = d; });
            const legacyPaths = ['assets/images/clinic-care.jpg', 'assets/images/clinic-hero.jpg', 'assets/images/clinic-suite.jpg'];
            parsed.products.forEach(function (p) {
              const def = defById[Number(p.id)];
              if (def) {
                // Upgrade untouched legacy placeholder images to dedicated studio product photography
                if (!p.image || legacyPaths.includes(p.image)) {
                  p.image = def.image;
                }
                if (!Array.isArray(p.images) || p.images.length < 2) {
                  p.images = [p.image].concat(def.images.filter(function (img) { return img !== p.image; }));
                }
              } else {
                if (!Array.isArray(p.images) || !p.images.length) {
                  p.images = [p.image || 'assets/images/shop/prod-flatlay.jpg'];
                }
              }
            });
            parsed.version = 4;
            migrated = true;
          }
          // Security migration: upgrade legacy default password to admin12345 if untouched
          if ((parsed.version || 1) < 5) {
            if (!parsed.settings.admin_password || parsed.settings.admin_password === 'aura2026') {
              parsed.settings.admin_password = 'admin12345';
            }
            parsed.version = 5;
            migrated = true;
          }
          // Migration v6: seed clinic/product reviews & clean legacy gender property
          if (!Array.isArray(parsed.reviews)) {
            parsed.reviews = defaultReviews();
            parsed.nextIds.reviews = Math.max(Number(parsed.nextIds.reviews || 1), 6);
            migrated = true;
          }
          if ((parsed.version || 1) < 6) {
            parsed.patients.forEach(function (pt) { if (pt && 'gender' in pt) delete pt.gender; });
            parsed.version = 6;
            migrated = true;
          }
          // Migration v8: replace dummy catalog with live clinic skincare products & remove legacy brand references
          if ((parsed.version || 1) < 8) {
            parsed.products = defaultProducts();
            parsed.product_categories = ['Sun Protection', 'Serums', 'Barrier Care', 'Cleansers', 'Sets & Duos', 'Minis & Travel'];
            parsed.nextIds.products = Math.max(Number(parsed.nextIds.products || 1), 16);
            if (parsed.settings && 'skincareUrl' in parsed.settings) delete parsed.settings.skincareUrl;
            (parsed.reviews || []).forEach(function (r) {
              if (r && typeof r.target === 'string' && /skintuition/i.test(r.target)) {
                r.target = r.target.replace(/^Skintuition\s+/i, '');
              }
            });
            parsed.version = 8;
            migrated = true;
          }
          // Migration v9: remove legacy SKU field from all products
          if ((parsed.version || 1) < 9) {
            (parsed.products || []).forEach(function (prod) { if (prod && 'sku' in prod) delete prod.sku; });
            parsed.version = 9;
            migrated = true;
          }
          // Migration v10: add treatment card image paths to all existing services
          if ((parsed.version || 1) < 10) {
            const defSvcs = defaultServices();
            const imgByName = {};
            const imgById = {};
            defSvcs.forEach(function (ds) {
              imgById[Number(ds.id)] = ds.image;
              imgByName[String(ds.name || '').toLowerCase()] = ds.image;
            });
            (parsed.services || []).forEach(function (sv) {
              if (!sv || sv.image) return;
              sv.image = imgByName[String(sv.name || '').toLowerCase()] || imgById[Number(sv.id)] || 'assets/images/clinic-care.jpg';
            });
            parsed.version = 10;
            migrated = true;
          }
          // Migration v11: add service_name to sessions for per-patient/per-service energy tracking
          if ((parsed.version || 1) < 11) {
            (parsed.sessions || []).forEach(function (ss) {
              if (!ss) return;
              if (!ss.service_name) {
                const l = String(ss.laser || '').toLowerCase();
                if (l.includes('q-switch') || l.includes('toning')) ss.service_name = 'Q-Switch Laser Toning';
                else if (l.includes('dermapen') || l.includes('prp')) ss.service_name = 'PRP Face with Microneedling';
                else if (l.includes('diode') || l.includes('hair removal')) ss.service_name = 'Laser Hair Removal';
                else if (l.includes('carbon') || l.includes('black doll')) ss.service_name = 'Black Doll Facial (Carbon Laser)';
                else ss.service_name = ss.laser || '';
              }
              if (Number(ss.id) === 1 && Number(ss.energy) === 6 && String(ss.laser || '').includes('Q-Switch')) {
                ss.energy = 20;
              }
            });
            parsed.version = 11;
            migrated = true;
          }
          // Migration v12: refresh default prose copy (blogs, services, products) while keeping custom edits, prices & stock
          if ((parsed.version || 1) < 12) {
            const freshBlogs = defaultBlogs();
            (parsed.blogs || []).forEach(function (b) {
              if (!b) return;
              const match = freshBlogs.find(function (fb) { return fb.slug === b.slug; });
              if (match) {
                b.title = match.title;
                b.excerpt = match.excerpt;
                b.content = match.content;
              }
            });
            const freshServices = defaultServices();
            (parsed.services || []).forEach(function (s) {
              if (!s) return;
              const match = freshServices.find(function (fs) { return Number(fs.id) === Number(s.id) || fs.name === s.name; });
              if (match) s.description = match.description;
            });
            const freshProducts = defaultProducts();
            (parsed.products || []).forEach(function (p) {
              if (!p) return;
              const match = freshProducts.find(function (fp) { return fp.slug === p.slug; });
              if (match) {
                p.short_desc = match.short_desc;
                p.description = match.description;
              }
            });
            parsed.version = 12;
            migrated = true;
          }
          // Migration v13: remove payment_ref and payment_status (all transactions are settled on the spot)
          if ((parsed.version || 1) < 13) {
            (parsed.orders || []).forEach(function (o) {
              if (!o) return;
              if ('payment_ref' in o) delete o.payment_ref;
              if ('payment_status' in o) delete o.payment_status;
            });
            (parsed.invoices || []).forEach(function (inv) {
              if (inv) inv.status = 'paid';
            });
            parsed.version = 13;
            migrated = true;
          }
          if (!Array.isArray(parsed.expense_categories) || !parsed.expense_categories.length) {
            parsed.expense_categories = ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'];
          }
          if (!Array.isArray(parsed.employee_roles) || !parsed.employee_roles.length) {
            parsed.employee_roles = ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'];
          }
          if (!Array.isArray(parsed.product_categories) || !parsed.product_categories.length) {
            parsed.product_categories = ['Sun Protection', 'Serums', 'Barrier Care', 'Cleansers', 'Sets & Duos', 'Minis & Travel'];
            (parsed.products || []).forEach(function (p) { if (p && p.category && !parsed.product_categories.includes(p.category)) parsed.product_categories.push(p.category); });
            migrated = true;
          }
          if (!Array.isArray(parsed.service_departments) || !parsed.service_departments.length) {
            parsed.service_departments = ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin Rejuvenation', 'Hair Restoration', 'Injectables'];
            (parsed.services || []).forEach(function (s) { if (s && s.department && !parsed.service_departments.includes(s.department)) parsed.service_departments.push(s.department); });
            migrated = true;
          }
          if (!Array.isArray(parsed.blog_categories) || !parsed.blog_categories.length) {
            parsed.blog_categories = ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin & Hair Restoration', 'Barrier & Skincare', 'Injectables'];
            (parsed.blogs || []).forEach(function (b) { if (b && b.category && !parsed.blog_categories.includes(b.category)) parsed.blog_categories.push(b.category); });
            migrated = true;
          }
          if (migrated) saveState(parsed, true);
          return parsed;
        }
      }
    } catch (e) {
      console.error('ClinicDB load error:', e);
    }
    const seed = createSeedState();
    saveState(seed, true);
    return seed;
  }

  function saveState(state, silent) {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('ClinicDB save error:', e);
    }
    if (!silent) {
      window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { updatedAt: state.updatedAt } }));
      if (state.settings && state.settings.supabase_url && state.settings.supabase_key) {
        pushToSupabase(state).catch(function () {});
      }
    }
  }

  function nextId(state, key) {
    const existing = state[key] || [];
    const maxExisting = existing.reduce(function (m, item) {
      return Math.max(m, Number(item.id) || 0);
    }, 0);
    const next = Math.max(Number(state.nextIds[key] || 1), maxExisting + 1);
    state.nextIds[key] = next + 1;
    return next;
  }

  // ── Period Filter Helper (supports both past financial ranges & upcoming booking windows) ──
  function matchesPeriod(isoDateStr, period, customRange) {
    if (!period || period === 'All') return true;
    if (!isoDateStr) return false;
    const dStr = String(isoDateStr).slice(0, 10);
    const today = todayISO();
    const now = new Date(today + 'T00:00:00');

    if (period === 'Daily' || period === 'Today') {
      return dStr === today;
    }
    if (period === 'ThisWeek') {
      // Current week window (today through +6 days, or within Monday-Sunday of current week)
      const dayOfWeek = now.getDay(); // 0=Sun..6=Sat
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() + mondayOffset);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      const s = startOfWeek.toISOString().slice(0, 10);
      const e = endOfWeek.toISOString().slice(0, 10);
      return dStr >= s && dStr <= e;
    }
    if (period === 'Weekly' || period === 'Week') {
      const weekAgo = new Date(now);
      weekAgo.setDate(now.getDate() - 7);
      return dStr >= weekAgo.toISOString().slice(0, 10);
    }
    if (period === 'Monthly' || period === 'Month' || period === 'ThisMonth') {
      return dStr.slice(0, 7) === today.slice(0, 7);
    }
    if (period === 'Annual') {
      return dStr.slice(0, 4) === today.slice(0, 4);
    }
    if (period === 'Custom' && customRange && customRange.start && customRange.end) {
      return dStr >= customRange.start && dStr <= customRange.end;
    }
    return true;
  }

  // Build personalized WhatsApp visit reminder link for any appointment
  function buildReminderWhatsAppUrl(appointment) {
    const s = loadState().settings;
    const tmpl = s.reminder_template || defaultSettings().reminder_template;
    const msg = tmpl
      .replace(/\{patient\}/g, appointment.patient_name || 'Patient')
      .replace(/\{clinic\}/g, s.clinicName || 'Aesthetic Aura')
      .replace(/\{subtitle\}/g, s.subtitle || 'By Dr. Maryum Qazi')
      .replace(/\{service\}/g, appointment.service_name || appointment.reason || 'Consultation')
      .replace(/\{date\}/g, formatDateDisplay(appointment.date))
      .replace(/\{time\}/g, formatTime12h(appointment.time))
      .replace(/\{address\}/g, s.shortAddress || s.address || 'New City Phase 2, Wah Cantt')
      .replace(/\{phone\}/g, s.phone || '0300 0140566');

    const waNumber = toWhatsAppPhone(appointment.patient_phone, s.whatsapp);
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
  }

  // ── Optional Supabase Cloud Sync ──
  async function pushToSupabase(stateOverride) {
    const state = stateOverride || loadState();
    const url = (state.settings.supabase_url || '').replace(/\/+$/, '');
    const key = state.settings.supabase_key || '';
    if (!url || !key) return { ok: false, error: 'Supabase not configured' };

    const res = await fetch(`${url}/rest/v1/clinic_state?on_conflict=id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: 'primary',
        payload: state,
        updated_at: state.updatedAt || new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(function () { return res.statusText; });
      return { ok: false, error: errText || `HTTP ${res.status}` };
    }
    return { ok: true };
  }

  async function pullFromSupabase() {
    const state = loadState();
    const url = (state.settings.supabase_url || '').replace(/\/+$/, '');
    const key = state.settings.supabase_key || '';
    if (!url || !key) return { ok: false, error: 'Supabase not configured' };

    const res = await fetch(`${url}/rest/v1/clinic_state?id=eq.primary&select=payload,updated_at`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });
    if (!res.ok) {
      const errText = await res.text().catch(function () { return res.statusText; });
      return { ok: false, error: errText || `HTTP ${res.status}` };
    }
    const rows = await res.json();
    if (!rows || !rows.length || !rows[0].payload) {
      return { ok: false, error: 'No remote backup found yet — try Push to Cloud first.' };
    }
    const remote = rows[0].payload;
    remote.settings = Object.assign(defaultSettings(), remote.settings || {}, {
      supabase_url: state.settings.supabase_url,
      supabase_key: state.settings.supabase_key,
    });
    saveState(remote, true);
    window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { updatedAt: remote.updatedAt, source: 'supabase' } }));
    return { ok: true, updatedAt: rows[0].updated_at };
  }

  // ── Public API ──
  const ClinicDB = {
    STORAGE_KEY,
    escapeHtml,
    formatCurrency,
    todayISO,
    offsetDateISO,
    monthISO,
    nowTime24,
    extractTime24,
    formatDateDisplay,
    formatTime12h,
    formatDateTimeDisplay,
    normalizePhone,
    toWhatsAppPhone,
    slugify,
    estimateReadTime,
    matchesPeriod,
    buildReminderWhatsAppUrl,

    getState: loadState,

    getSettings: function () {
      return loadState().settings;
    },

    updateSettings: function (partial) {
      const state = loadState();
      state.settings = Object.assign({}, state.settings, partial);
      saveState(state);
      return state.settings;
    },

    // ── Blogs ──
    getBlogs: function (publishedOnly) {
      const list = loadState().blogs || [];
      const sorted = list.slice().sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || '')) || (Number(b.id) - Number(a.id));
      });
      return publishedOnly ? sorted.filter(function (b) { return b.status !== 'draft'; }) : sorted;
    },

    getBlogBySlug: function (slug) {
      const clean = String(slug || '').trim().toLowerCase();
      return (loadState().blogs || []).find(function (b) {
        return String(b.slug || '').toLowerCase() === clean || String(b.id) === clean;
      }) || null;
    },

    saveBlog: function (data) {
      const state = loadState();
      if (!Array.isArray(state.blogs)) state.blogs = [];
      const title = String(data.title || '').trim();
      const content = String(data.content || '').trim();
      const excerpt = String(data.excerpt || '').trim() || content.replace(/##\s*/g, '').slice(0, 175) + '...';
      const readTime = String(data.readTime || '').trim() || estimateReadTime(content);

      if (data.id) {
        const idx = state.blogs.findIndex(function (b) { return Number(b.id) === Number(data.id); });
        if (idx >= 0) {
          state.blogs[idx] = Object.assign({}, state.blogs[idx], {
            title: title,
            slug: data.slug ? slugify(data.slug) : state.blogs[idx].slug || slugify(title),
            category: String(data.category || 'Clinical Dermatology').trim(),
            author: String(data.author || 'Dr. Maryum Qazi').trim(),
            date: data.date || state.blogs[idx].date || todayISO(),
            readTime: readTime,
            image: data.image || state.blogs[idx].image || 'assets/images/clinic-care.jpg',
            excerpt: excerpt,
            content: content,
            status: data.status || 'published',
          });
          saveState(state);
          return state.blogs[idx];
        }
      }

      const id = nextId(state, 'blogs');
      let slug = slugify(data.slug || title);
      if (state.blogs.some(function (b) { return b.slug === slug; })) {
        slug = `${slug}-${id}`;
      }
      const record = {
        id: id,
        slug: slug,
        title: title,
        category: String(data.category || 'Clinical Dermatology').trim(),
        author: String(data.author || 'Dr. Maryum Qazi').trim(),
        date: data.date || todayISO(),
        readTime: readTime,
        image: data.image || 'assets/images/clinic-care.jpg',
        excerpt: excerpt,
        content: content,
        status: data.status || 'published',
      };
      state.blogs.unshift(record);
      saveState(state);
      return record;
    },

    deleteBlog: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.blogs = (state.blogs || []).filter(function (b) { return Number(b.id) !== numId; });
      saveState(state);
    },

    // ── Patients ──
    getPatients: function () {
      return loadState().patients;
    },

    getPatientById: function (id) {
      const numId = Number(id);
      return loadState().patients.find(function (p) { return Number(p.id) === numId; }) || null;
    },

    savePatient: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.patients.findIndex(function (p) { return Number(p.id) === Number(data.id); });
        if (idx >= 0) {
          const updated = Object.assign({}, state.patients[idx], data, { id: Number(data.id) });
          state.patients[idx] = updated;
          // Keep denormalized patient name/phone synchronized across appointments & invoices
          state.appointments.forEach(function (a) {
            if (Number(a.patient_id) === updated.id) {
              a.patient_name = updated.name;
              a.patient_phone = updated.phone;
            }
          });
          state.invoices.forEach(function (inv) {
            if (Number(inv.patient_id) === updated.id) {
              inv.patient_name = updated.name;
            }
          });
          saveState(state);
          return updated;
        }
      }
      const record = {
        id: nextId(state, 'patients'),
        name: String(data.name || '').trim(),
        age: data.age ? Number(data.age) : '',
        phone: String(data.phone || '').trim(),
        email: String(data.email || '').trim(),
        address: String(data.address || '').trim(),
        blood_group: String(data.blood_group || '').trim(),
        weight: data.weight ? Number(data.weight) : '',
        allergies: String(data.allergies || '').trim(),
        chronic_diseases: String(data.chronic_diseases || '').trim(),
        medical_history: String(data.medical_history || '').trim(),
        laser: String(data.laser || '').trim(),
        session: String(data.session || '').trim(),
        created_at: new Date().toISOString(),
      };
      state.patients.unshift(record);
      saveState(state);
      return record;
    },

    deletePatient: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.patients = state.patients.filter(function (p) { return Number(p.id) !== numId; });
      saveState(state);
    },

    // ── Doctors ──
    getDoctors: function () {
      return loadState().doctors;
    },

    saveDoctor: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.doctors.findIndex(function (d) { return Number(d.id) === Number(data.id); });
        if (idx >= 0) {
          state.doctors[idx] = Object.assign({}, state.doctors[idx], data, {
            id: Number(data.id),
            visit_fee: Number(data.visit_fee || 0),
          });
          saveState(state);
          return state.doctors[idx];
        }
      }
      const record = {
        id: nextId(state, 'doctors'),
        name: String(data.name || '').trim(),
        department: String(data.department || 'Dermatology & Aesthetics').trim(),
        specialization: String(data.specialization || '').trim(),
        mobile: String(data.mobile || '').trim(),
        visit_fee: Number(data.visit_fee || 0),
        status: data.status || 'active',
        created_at: new Date().toISOString(),
      };
      state.doctors.unshift(record);
      saveState(state);
      return record;
    },

    deleteDoctor: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.doctors = state.doctors.filter(function (d) { return Number(d.id) !== numId; });
      saveState(state);
    },

    // ── Services ──
    getServices: function (webOnly) {
      const list = loadState().services;
      return webOnly ? list.filter(function (s) { return s.showOnWeb !== false; }) : list;
    },

    saveService: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.services.findIndex(function (s) { return Number(s.id) === Number(data.id); });
        if (idx >= 0) {
          state.services[idx] = Object.assign({}, state.services[idx], data, {
            id: Number(data.id),
            cost: Number(data.cost || 0),
            old_cost: Math.max(0, Number(data.old_cost || 0)),
          });
          saveState(state);
          return state.services[idx];
        }
      }
      const record = {
        id: nextId(state, 'services'),
        name: String(data.name || '').trim(),
        department: String(data.department || 'Clinical Dermatology').trim(),
        cost: Number(data.cost || 0),
        old_cost: Math.max(0, Number(data.old_cost || 0)),
        duration: String(data.duration || '45 min').trim(),
        image: String(data.image || 'assets/images/clinic-care.jpg').trim(),
        description: String(data.description || '').trim(),
        featured: Boolean(data.featured),
        showOnWeb: data.showOnWeb !== false,
        created_at: new Date().toISOString(),
      };
      state.services.unshift(record);
      saveState(state);
      return record;
    },

    deleteService: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.services = state.services.filter(function (s) { return Number(s.id) !== numId; });
      saveState(state);
    },

    // ── Products & E-Commerce Catalog ──
    getProducts: function (webOnly) {
      const list = loadState().products || [];
      return webOnly ? list.filter(function (p) { return p.showOnWeb !== false; }) : list;
    },

    getProductById: function (id) {
      return (loadState().products || []).find(function (p) { return Number(p.id) === Number(id); }) || null;
    },

    getProductBySlug: function (slug) {
      const target = String(slug || '').trim().toLowerCase();
      return (loadState().products || []).find(function (p) {
        return String(p.slug || '').toLowerCase() === target || String(p.id) === target;
      }) || null;
    },

    saveProduct: function (data) {
      const state = loadState();
      const cleanName = String(data.name || '').trim();
      const cleanSlug = String(data.slug || '').trim() || slugify(cleanName);
      const primaryImg = String(data.image || 'assets/images/shop/prod-flatlay.jpg').trim();
      const cleanImages = Array.isArray(data.images) && data.images.length
        ? Array.from(new Set([primaryImg].concat(data.images.map(function (u) { return String(u || '').trim(); }).filter(Boolean))))
        : null;

      // Normalize variable product sizes/prices if enabled
      const isVariable = data.product_type === 'variable' && Array.isArray(data.variants);
      const cleanVariants = isVariable
        ? data.variants
            .map(function (v) {
              return {
                size: String((v && v.size) || '').trim(),
                price: Math.max(0, Number((v && v.price) || 0)),
                compare_price: Math.max(0, Number((v && v.compare_price) || 0)),
                stock: Math.max(0, Number((v && v.stock) || 0)),
              };
            })
            .filter(function (v) { return v.size && v.price > 0; })
        : [];
      const useVariants = isVariable && cleanVariants.length > 0;
      const lowestVar = useVariants
        ? cleanVariants.slice().sort(function (a, b) { return a.price - b.price; })[0]
        : null;
      const derivedPrice = useVariants ? lowestVar.price : Number(data.price || 0);
      const derivedCompare = useVariants ? Number(lowestVar.compare_price || 0) : Number(data.compare_price || 0);
      const derivedStock = useVariants
        ? cleanVariants.reduce(function (s, v) { return s + v.stock; }, 0)
        : Math.max(0, Number(data.stock || 0));
      const derivedSize = useVariants
        ? cleanVariants.map(function (v) { return v.size; }).join(' / ')
        : String(data.size || '30 ml').trim();

      if (data.id) {
        const idx = state.products.findIndex(function (p) { return Number(p.id) === Number(data.id); });
        if (idx >= 0) {
          const prevImages = Array.isArray(state.products[idx].images) ? state.products[idx].images : [state.products[idx].image || primaryImg];
          const mergedImages = cleanImages || Array.from(new Set([primaryImg].concat(prevImages.filter(Boolean))));
          state.products[idx] = Object.assign({}, state.products[idx], data, {
            id: Number(data.id),
            name: cleanName || state.products[idx].name,
            slug: cleanSlug,
            category: String(data.category || state.products[idx].category || 'Skincare').trim(),
            product_type: useVariants ? 'variable' : 'simple',
            variants: useVariants ? cleanVariants : [],
            size: derivedSize,
            price: derivedPrice,
            compare_price: derivedCompare,
            stock: derivedStock,
            image: primaryImg,
            images: mergedImages,
            showOnWeb: data.showOnWeb !== false,
            featured: Boolean(data.featured),
          });
          saveState(state);
          return state.products[idx];
        }
      }
      const id = nextId(state, 'products');
      const record = {
        id: id,
        slug: cleanSlug,
        name: cleanName,
        category: String(data.category || 'Skincare').trim(),
        product_type: useVariants ? 'variable' : 'simple',
        variants: useVariants ? cleanVariants : [],
        size: derivedSize,
        price: derivedPrice,
        compare_price: derivedCompare,
        stock: derivedStock,
        badge: String(data.badge || '').trim(),
        image: primaryImg,
        images: cleanImages || [primaryImg, 'assets/images/shop/prod-flatlay.jpg', 'assets/images/clinic-care.jpg'],
        skin_type: String(data.skin_type || 'All Skin Types').trim(),
        short_desc: String(data.short_desc || '').trim(),
        description: String(data.description || '').trim(),
        ingredients: String(data.ingredients || '').trim(),
        how_to_use: String(data.how_to_use || '').trim(),
        featured: Boolean(data.featured),
        showOnWeb: data.showOnWeb !== false,
        created_at: new Date().toISOString(),
      };
      state.products.unshift(record);
      saveState(state);
      return record;
    },

    deleteProduct: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.products = state.products.filter(function (p) { return Number(p.id) !== numId; });
      saveState(state);
    },

    // ── Shopping Cart Engine (Persisted in localStorage, Supports Variable Sizes) ──
    getCart: function () {
      try {
        const raw = localStorage.getItem(CART_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(arr)) return [];
        const products = loadState().products || [];
        return arr.map(function (entry) {
          const prod = products.find(function (p) { return Number(p.id) === Number(entry.product_id); });
          if (!prod || prod.showOnWeb === false) return null;
          const vSize = String(entry.variant_size || '').trim();
          const hasVars = prod.product_type === 'variable' && Array.isArray(prod.variants) && prod.variants.length > 0;
          const matchedVar = hasVars
            ? (prod.variants.find(function (v) { return v.size === vSize; }) || prod.variants[0])
            : null;
          const unitPrice = matchedVar ? Number(matchedVar.price || 0) : Number(prod.price || 0);
          const maxQty = Math.max(0, Number(matchedVar ? matchedVar.stock : prod.stock || 0));
          const displaySize = matchedVar ? matchedVar.size : (prod.size || '');
          if (maxQty === 0) return null;
          return {
            product_id: prod.id,
            variant_size: matchedVar ? matchedVar.size : '',
            slug: prod.slug,
            name: prod.name,
            category: prod.category,
            size: displaySize,
            price: unitPrice,
            image: prod.image || 'assets/images/shop/prod-flatlay.jpg',
            stock: maxQty,
            quantity: Math.min(Math.max(1, Number(entry.quantity || 1)), maxQty),
          };
        }).filter(Boolean);
      } catch (e) {
        return [];
      }
    },

    saveCart: function (items) {
      const compact = (items || []).map(function (it) {
        return {
          product_id: Number(it.product_id),
          variant_size: String(it.variant_size || '').trim(),
          quantity: Math.max(1, Number(it.quantity || 1)),
        };
      });
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(compact));
      } catch (e) {}
      window.dispatchEvent(new CustomEvent('aa-cart-update', { detail: { count: compact.reduce(function (s, i) { return s + i.quantity; }, 0) } }));
    },

    getCartCount: function () {
      return this.getCart().reduce(function (s, it) { return s + it.quantity; }, 0);
    },

    getCartTotals: function () {
      const items = this.getCart();
      const cfg = loadState().settings || defaultSettings();
      const subtotal = items.reduce(function (s, it) { return s + (it.price * it.quantity); }, 0);
      const threshold = Number(cfg.free_shipping_threshold || 5000);
      const fee = Number(cfg.shipping_fee || 250);
      const shipping = subtotal === 0 ? 0 : (subtotal >= threshold ? 0 : fee);
      return {
        items: items,
        count: items.reduce(function (s, it) { return s + it.quantity; }, 0),
        subtotal: subtotal,
        shipping: shipping,
        freeThreshold: threshold,
        remainingForFree: Math.max(0, threshold - subtotal),
        total: subtotal + shipping,
      };
    },

    addToCart: function (productId, qty, variantSize) {
      const prod = this.getProductById(productId);
      if (!prod || prod.showOnWeb === false) return { ok: false, error: 'Product unavailable' };
      const hasVars = prod.product_type === 'variable' && Array.isArray(prod.variants) && prod.variants.length > 0;
      const vSize = String(variantSize || '').trim();
      const matchedVar = hasVars
        ? (prod.variants.find(function (v) { return v.size === vSize; }) || prod.variants.find(function (v) { return Number(v.stock) > 0; }) || prod.variants[0])
        : null;
      const maxStock = matchedVar ? Number(matchedVar.stock || 0) : Number(prod.stock || 0);
      if (maxStock <= 0) return { ok: false, error: 'Selected size is currently out of stock' };
      const keySize = matchedVar ? matchedVar.size : '';
      const cart = this.getCart();
      const existing = cart.find(function (c) {
        return Number(c.product_id) === Number(prod.id) && String(c.variant_size || '') === keySize;
      });
      const addQty = Math.max(1, Number(qty || 1));
      if (existing) {
        existing.quantity = Math.min(maxStock, existing.quantity + addQty);
      } else {
        cart.push({ product_id: prod.id, variant_size: keySize, quantity: Math.min(maxStock, addQty) });
      }
      this.saveCart(cart);
      return { ok: true, product: prod, variantSize: keySize, count: this.getCartCount() };
    },

    updateCartQty: function (productId, qty, variantSize) {
      const cart = this.getCart();
      const keySize = String(variantSize || '').trim();
      const matches = function (c) {
        return Number(c.product_id) === Number(productId) && (!keySize || String(c.variant_size || '') === keySize);
      };
      const q = Number(qty || 0);
      if (q <= 0) {
        this.saveCart(cart.filter(function (c) { return !matches(c); }));
        return;
      }
      const item = cart.find(matches);
      if (item) {
        item.quantity = Math.min(item.stock, q);
        this.saveCart(cart);
      }
    },

    removeFromCart: function (productId, variantSize) {
      const keySize = String(variantSize || '').trim();
      const cart = this.getCart().filter(function (c) {
        return !(Number(c.product_id) === Number(productId) && (!keySize || String(c.variant_size || '') === keySize));
      });
      this.saveCart(cart);
    },

    clearCart: function () {
      this.saveCart([]);
    },

    // ── Online E-Commerce Orders Engine ──
    getOrders: function () {
      return loadState().orders || [];
    },

    getOrderById: function (id) {
      return (loadState().orders || []).find(function (o) { return Number(o.id) === Number(id); }) || null;
    },

    createOrder: function (payload) {
      const state = loadState();
      if (!Array.isArray(state.orders)) state.orders = [];
      const cfg = state.settings || defaultSettings();
      const requestedItems = Array.isArray(payload.items) && payload.items.length ? payload.items : this.getCart();
      if (!requestedItems.length) throw new Error('Your shopping bag is empty.');

      const orderItems = [];
      requestedItems.forEach(function (it) {
        const prod = state.products.find(function (p) { return Number(p.id) === Number(it.product_id); });
        if (!prod) return;
        const vSize = String(it.variant_size || it.size || '').trim();
        const hasVars = prod.product_type === 'variable' && Array.isArray(prod.variants) && prod.variants.length > 0;
        const matchedVar = hasVars
          ? (prod.variants.find(function (v) { return v.size === vSize; }) || prod.variants[0])
          : null;
        const avail = matchedVar ? Number(matchedVar.stock || 0) : Number(prod.stock || 0);
        const qty = Math.min(Math.max(1, Number(it.quantity || 1)), Math.max(1, avail));
        if (matchedVar) {
          matchedVar.stock = Math.max(0, Number(matchedVar.stock || 0) - qty);
          prod.stock = prod.variants.reduce(function (s, v) { return s + Number(v.stock || 0); }, 0);
        } else {
          prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
        }
        orderItems.push({
          product_id: prod.id,
          variant_size: matchedVar ? matchedVar.size : '',
          name: matchedVar ? `${prod.name} (${matchedVar.size})` : prod.name,
          size: matchedVar ? matchedVar.size : (prod.size || ''),
          price: matchedVar ? Number(matchedVar.price || 0) : Number(prod.price || 0),
          quantity: qty,
          image: prod.image || 'assets/images/shop/prod-flatlay.jpg',
        });
      });

      const subtotal = orderItems.reduce(function (s, i) { return s + (i.price * i.quantity); }, 0);
      const threshold = Number(cfg.free_shipping_threshold || 5000);
      const fee = Number(cfg.shipping_fee || 250);
      const shipping = subtotal >= threshold ? 0 : fee;
      const total = subtotal + shipping;
      const id = nextId(state, 'orders');
      const nowDate = new Date();
      const orderNum = `ORD-${String(nowDate.getFullYear()).slice(-2)}${String(nowDate.getMonth() + 1).padStart(2, '0')}-${100 + id}`;

      const order = {
        id: id,
        order_number: orderNum,
        customer_name: String(payload.customer_name || '').trim(),
        customer_phone: String(payload.customer_phone || '').trim(),
        email: String(payload.email || '').trim(),
        city: String(payload.city || '').trim(),
        address: String(payload.address || '').trim(),
        notes: String(payload.notes || '').trim(),
        items: orderItems,
        subtotal: subtotal,
        shipping: shipping,
        total: total,
        payment_method: payload.payment_method === 'Online' ? 'Online' : 'COD',
        status: 'pending',
        date: todayISO(),
        time: nowTime24(nowDate),
        created_at: nowDate.toISOString(),
      };

      state.orders.unshift(order);
      saveState(state);
      this.clearCart();
      // Instant cross-tab notification for open Admin portals
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('aa_clinic_orders');
          ch.postMessage({ type: 'new_order', order: order });
          ch.close();
        }
      } catch (e) {}
      try {
        window.dispatchEvent(new CustomEvent('aa-new-order', { detail: order }));
      } catch (e) {}
      return order;
    },

    updateOrderStatus: function (id, newStatus) {
      const state = loadState();
      const order = (state.orders || []).find(function (o) { return Number(o.id) === Number(id); });
      if (!order) return null;
      const prev = order.status;
      // Restore stock if moving into cancelled; deduct again if reactivating from cancelled
      if (prev !== 'cancelled' && newStatus === 'cancelled') {
        (order.items || []).forEach(function (it) {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.product_id); });
          if (!prod) return;
          if (it.variant_size && Array.isArray(prod.variants)) {
            const mv = prod.variants.find(function (v) { return v.size === it.variant_size; });
            if (mv) mv.stock = Number(mv.stock || 0) + Number(it.quantity || 1);
            prod.stock = prod.variants.reduce(function (s, v) { return s + Number(v.stock || 0); }, 0);
          } else {
            prod.stock = Number(prod.stock || 0) + Number(it.quantity || 1);
          }
        });
      } else if (prev === 'cancelled' && newStatus !== 'cancelled') {
        (order.items || []).forEach(function (it) {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.product_id); });
          if (!prod) return;
          if (it.variant_size && Array.isArray(prod.variants)) {
            const mv = prod.variants.find(function (v) { return v.size === it.variant_size; });
            if (mv) mv.stock = Math.max(0, Number(mv.stock || 0) - Number(it.quantity || 1));
            prod.stock = prod.variants.reduce(function (s, v) { return s + Number(v.stock || 0); }, 0);
          } else {
            prod.stock = Math.max(0, Number(prod.stock || 0) - Number(it.quantity || 1));
          }
        });
      }
      order.status = newStatus;
      saveState(state);
      return order;
    },

    deleteOrder: function (id) {
      const state = loadState();
      const numId = Number(id);
      const target = (state.orders || []).find(function (o) { return Number(o.id) === numId; });
      if (target && target.status !== 'cancelled') {
        (target.items || []).forEach(function (it) {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.product_id); });
          if (prod) prod.stock = Number(prod.stock || 0) + Number(it.quantity || 1);
        });
      }
      state.orders = (state.orders || []).filter(function (o) { return Number(o.id) !== numId; });
      saveState(state);
    },

    buildOrderWhatsAppUrl: function (order, forCustomer) {
      const cfg = loadState().settings || defaultSettings();
      const lines = (order.items || []).map(function (it) {
        return `• ${it.name} x${it.quantity} (${formatCurrency(it.price * it.quantity)})`;
      }).join('\n');
      let msg = '';
      if (forCustomer) {
        msg = `Assalam-o-Alaikum ${order.customer_name}! Update from ${cfg.clinicName} (${cfg.subtitle}) regarding your skincare order ${order.order_number}:\nStatus: ${String(order.status || 'pending').toUpperCase()}\n${lines}\nTotal: ${formatCurrency(order.total)} (${order.payment_method})\nDelivery: ${order.address}, ${order.city}. Thank you for choosing Aesthetic Aura!`;
        return `https://wa.me/${toWhatsAppPhone(order.customer_phone, cfg.whatsapp)}?text=${encodeURIComponent(msg)}`;
      }
      msg = `Assalam-o-Alaikum Aesthetic Aura Clinic! I just placed an online skincare order:\nOrder #: ${order.order_number}\nName: ${order.customer_name}\nPhone: ${order.customer_phone}\nCity: ${order.city}\nAddress: ${order.address}\nItems:\n${lines}\nTotal: ${formatCurrency(order.total)} (${order.payment_method})`;
      return `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}`;
    },

    getProductSalesSummary: function () {
      const state = loadState();
      const map = {};
      let posRevenue = 0;
      let onlineRevenue = 0;

      (state.invoices || []).forEach(function (inv) {
        (inv.items || []).forEach(function (it) {
          if (it.type === 'product') {
            const net = Math.max(0, (Number(it.price || 0) * Number(it.quantity || 1)) - Number(it.discount || 0));
            posRevenue += net;
            if (!map[it.ref_id]) map[it.ref_id] = { units: 0, revenue: 0 };
            map[it.ref_id].units += Number(it.quantity || 1);
            map[it.ref_id].revenue += net;
          }
        });
      });

      (state.orders || []).filter(function (o) { return o.status !== 'cancelled'; }).forEach(function (ord) {
        (ord.items || []).forEach(function (it) {
          const net = Number(it.price || 0) * Number(it.quantity || 1);
          onlineRevenue += net;
          if (!map[it.product_id]) map[it.product_id] = { units: 0, revenue: 0 };
          map[it.product_id].units += Number(it.quantity || 1);
          map[it.product_id].revenue += net;
        });
      });

      return { byProduct: map, posRevenue: posRevenue, onlineRevenue: onlineRevenue, totalRevenue: posRevenue + onlineRevenue };
    },

    // ── Appointments & Online Patient Booking ──
    getAppointments: function () {
      return loadState().appointments;
    },

    hasSlotConflict: function (date, time, doctorId, ignoreId) {
      return loadState().appointments.some(function (a) {
        if (ignoreId && Number(a.id) === Number(ignoreId)) return false;
        if (a.status === 'cancelled') return false;
        return a.date === date && a.time === time && Number(a.doctor_id) === Number(doctorId);
      });
    },

    markAppointmentReminded: function (id) {
      const state = loadState();
      const item = state.appointments.find(function (a) { return Number(a.id) === Number(id); });
      if (item) {
        item.reminder_notified = true;
        item.reminded_at = new Date().toISOString();
        saveState(state);
      }
      return item;
    },

    saveAppointment: function (data) {
      const state = loadState();
      let patientId = data.patient_id ? Number(data.patient_id) : null;
      let patientName = data.patient_name || '';
      let patientPhone = data.patient_phone || '';

      if (patientId) {
        const p = state.patients.find(function (x) { return Number(x.id) === patientId; });
        if (p) {
          patientName = p.name;
          patientPhone = p.phone;
        }
      }

      if (data.id) {
        const idx = state.appointments.findIndex(function (a) { return Number(a.id) === Number(data.id); });
        if (idx >= 0) {
          state.appointments[idx] = Object.assign({}, state.appointments[idx], data, {
            id: Number(data.id),
            patient_id: patientId,
            patient_name: patientName,
            patient_phone: patientPhone,
            doctor_id: data.doctor_id ? Number(data.doctor_id) : state.appointments[idx].doctor_id,
          });
          saveState(state);
          return state.appointments[idx];
        }
      }

      const id = nextId(state, 'appointments');
      const record = {
        id: id,
        booking_ref: data.booking_ref || `AA-${1000 + id}`,
        patient_id: patientId,
        patient_name: patientName,
        patient_phone: patientPhone,
        doctor_id: data.doctor_id ? Number(data.doctor_id) : (state.doctors[0] ? state.doctors[0].id : 1),
        service_name: String(data.service_name || '').trim(),
        date: data.date || todayISO(),
        time: data.time || '12:00',
        reminder_date: data.reminder_date || data.date || todayISO(),
        reminder_time: data.reminder_time || '11:30',
        reminder_notified: false,
        reason: String(data.reason || data.service_name || 'Consultation').trim(),
        status: data.status || 'pending',
        source: data.source || 'clinic',
        created_at: new Date().toISOString(),
      };
      state.appointments.unshift(record);
      saveState(state);
      return record;
    },

    bookFromWebsite: function (payload) {
      const state = loadState();
      const cleanName = String(payload.name || '').trim();
      const cleanPhone = String(payload.phone || '').trim();
      const normPhone = normalizePhone(cleanPhone);

      let patient = null;
      if (normPhone) {
        patient = state.patients.find(function (p) {
          return normalizePhone(p.phone) === normPhone;
        });
      }
      if (!patient) {
        patient = {
          id: nextId(state, 'patients'),
          name: cleanName,
          age: payload.age ? Number(payload.age) : '',
          phone: cleanPhone,
          email: String(payload.email || '').trim(),
          address: String(payload.address || '').trim(),
          blood_group: '',
          weight: '',
          allergies: '',
          chronic_diseases: '',
          medical_history: payload.notes ? `Web booking note: ${payload.notes}` : '',
          laser: '',
          session: '',
          created_at: new Date().toISOString(),
        };
        state.patients.unshift(patient);
      }

      const appId = nextId(state, 'appointments');
      const bookingRef = `AA-${String(new Date().getFullYear()).slice(-2)}${String(new Date().getMonth() + 1).padStart(2, '0')}-${100 + appId}`;
      const serviceText = String(payload.service || 'Dermatology Consultation').trim();
      const reasonText = payload.notes ? `${serviceText} — ${String(payload.notes).trim()}` : serviceText;

      const appointment = {
        id: appId,
        booking_ref: bookingRef,
        patient_id: patient.id,
        patient_name: patient.name,
        patient_phone: patient.phone,
        doctor_id: payload.doctor_id ? Number(payload.doctor_id) : (state.doctors[0] ? state.doctors[0].id : 1),
        service_name: serviceText,
        date: payload.date || todayISO(),
        time: payload.time || '12:00',
        reminder_date: payload.date || todayISO(),
        reminder_time: payload.time || '11:30',
        reminder_notified: false,
        reason: reasonText,
        status: 'pending',
        source: 'website',
        created_at: new Date().toISOString(),
      };
      state.appointments.unshift(appointment);
      saveState(state);
      return { appointment: appointment, patient: patient };
    },

    updateAppointmentStatus: function (id, status) {
      const state = loadState();
      const numId = Number(id);
      const item = state.appointments.find(function (a) { return Number(a.id) === numId; });
      if (item) {
        item.status = status;
        saveState(state);
      }
      return item;
    },

    deleteAppointment: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.appointments = state.appointments.filter(function (a) { return Number(a.id) !== numId; });
      saveState(state);
    },

    // ── Sessions ──
    getSessions: function () {
      return loadState().sessions;
    },

    saveSession: function (data) {
      const state = loadState();
      const parsedEnergy = (data.energy !== '' && data.energy !== undefined && data.energy !== null) ? Number(data.energy) : 0;
      const cleanEnergy = isNaN(parsedEnergy) ? 0 : parsedEnergy;
      const cleanService = String(data.service_name || '').trim();
      if (data.id) {
        const idx = state.sessions.findIndex(function (s) { return Number(s.id) === Number(data.id); });
        if (idx >= 0) {
          state.sessions[idx] = Object.assign({}, state.sessions[idx], data, {
            id: Number(data.id),
            patient_id: Number(data.patient_id),
            doctor_id: Number(data.doctor_id),
            service_name: cleanService || state.sessions[idx].service_name || String(data.laser || '').trim(),
            energy: cleanEnergy,
          });
          saveState(state);
          return state.sessions[idx];
        }
      }
      const record = {
        id: nextId(state, 'sessions'),
        patient_id: Number(data.patient_id),
        doctor_id: Number(data.doctor_id),
        date: data.date || todayISO(),
        service_name: cleanService || String(data.laser || '').trim(),
        description: String(data.description || '').trim(),
        products: String(data.products || '').trim(),
        advices: String(data.advices || '').trim(),
        diseases: String(data.diseases || '').trim(),
        laser: String(data.laser || '').trim(),
        session: String(data.session || '').trim(),
        energy: cleanEnergy,
        created_at: new Date().toISOString(),
      };
      state.sessions.unshift(record);
      saveState(state);
      return record;
    },

    getLastEnergyForPatient: function (patientId, serviceName) {
      const pid = Number(patientId);
      if (!pid) return null;
      const target = String(serviceName || '').trim().toLowerCase();
      const all = loadState().sessions
        .filter(function (s) { return Number(s.patient_id) === pid; })
        .slice()
        .sort(function (a, b) {
          const byDate = String(b.date || '').localeCompare(String(a.date || ''));
          if (byDate !== 0) return byDate;
          return Number(b.id || 0) - Number(a.id || 0);
        });
      if (!all.length) return null;

      let matches = [];
      if (target) {
        matches = all.filter(function (s) {
          const sName = String(s.service_name || '').trim().toLowerCase();
          const sLaser = String(s.laser || '').trim().toLowerCase();
          return sName === target || sLaser === target || (sName && sName.includes(target)) || (target.includes(sName) && sName.length > 3);
        });
      } else {
        matches = all;
      }
      const withEnergy = matches.filter(function (s) { return Number(s.energy || 0) > 0; });
      const latest = withEnergy[0] || null;
      if (!latest) return { found: false, totalSessions: matches.length, lastEnergy: 0, suggestedNext: 0 };
      const lastE = Number(latest.energy || 0);
      return {
        found: true,
        lastEnergy: lastE,
        suggestedNext: lastE + 5,
        lastDate: latest.date || '',
        lastLaser: latest.laser || '',
        lastService: latest.service_name || latest.laser || 'Treatment',
        lastSessionLabel: latest.session || '',
        totalSessions: matches.length,
        history: withEnergy.slice(0, 6).map(function (s) {
          return { id: s.id, date: s.date, energy: Number(s.energy || 0), session: s.session || '' };
        }),
      };
    },

    getPatientEnergySummary: function (patientId) {
      const pid = Number(patientId);
      if (!pid) return [];
      const sessions = loadState().sessions
        .filter(function (s) { return Number(s.patient_id) === pid; })
        .slice()
        .sort(function (a, b) {
          const byDate = String(b.date || '').localeCompare(String(a.date || ''));
          if (byDate !== 0) return byDate;
          return Number(b.id || 0) - Number(a.id || 0);
        });

      const byService = {};
      const order = [];
      sessions.forEach(function (s) {
        const keyName = String(s.service_name || s.laser || 'Treatment').trim();
        const k = keyName.toLowerCase();
        if (!byService[k]) {
          byService[k] = { service_name: keyName, laser: s.laser || '', sessions: [], last_energy: 0, prev_energy: 0, last_date: s.date || '', last_session: s.session || '' };
          order.push(k);
        }
        byService[k].sessions.push(s);
        if (Number(s.energy || 0) > 0) {
          if (!byService[k].last_energy) {
            byService[k].last_energy = Number(s.energy || 0);
            byService[k].last_date = s.date || byService[k].last_date;
          } else if (!byService[k].prev_energy) {
            byService[k].prev_energy = Number(s.energy || 0);
          }
        }
      });

      return order.map(function (k) {
        const item = byService[k];
        return {
          service_name: item.service_name,
          laser: item.laser,
          count: item.sessions.length,
          last_energy: item.last_energy,
          prev_energy: item.prev_energy,
          suggested_next: item.last_energy > 0 ? item.last_energy + 5 : 0,
          last_date: item.last_date,
          last_session: item.last_session,
        };
      });
    },

    deleteSession: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.sessions = state.sessions.filter(function (s) { return Number(s.id) !== numId; });
      saveState(state);
    },

    // ── Invoices / Billing ──
    getInvoices: function () {
      return loadState().invoices;
    },

    createInvoice: function (data) {
      const state = loadState();
      const id = nextId(state, 'invoices');
      const items = (data.items || []).map(function (it) {
        return {
          type: it.type,
          ref_id: Number(it.ref_id),
          name: String(it.name || ''),
          quantity: Math.max(1, Number(it.quantity || 1)),
          price: Number(it.price || 0),
          discount: Number(it.discount || 0),
        };
      });

      const subtotal = items.reduce(function (sum, it) { return sum + (it.price * it.quantity); }, 0);
      const itemDiscount = items.reduce(function (sum, it) { return sum + (it.discount || 0); }, 0);
      const extraDiscount = Number(data.discount || 0);
      const total = Math.max(0, subtotal - itemDiscount - extraDiscount);

      const method = data.payment_method || 'Cash';
      let cashAmt = 0;
      let onlineAmt = 0;
      if (method === 'Cash') cashAmt = total;
      else if (method === 'Online') onlineAmt = total;
      else {
        cashAmt = Number(data.cash_amount || 0);
        onlineAmt = Number(data.online_amount || 0);
      }

      // Auto-decrement product stock
      items.forEach(function (it) {
        if (it.type === 'product') {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.ref_id); });
          if (prod) {
            prod.stock = Math.max(0, Number(prod.stock || 0) - it.quantity);
          }
        }
      });

      let patientName = data.patient_name || 'Walking Customer';
      let address = data.address || '';
      if (data.patient_id) {
        const p = state.patients.find(function (x) { return Number(x.id) === Number(data.patient_id); });
        if (p) {
          patientName = p.name;
          if (!address) address = p.address || '';
        }
      }

      const nowDate = new Date();
      const invoice = {
        id: id,
        invoice_number: `INV-${1000 + id}`,
        patient_id: data.patient_id ? Number(data.patient_id) : null,
        patient_name: patientName,
        date: data.date || todayISO(),
        time: data.time || nowTime24(nowDate),
        subtotal: subtotal,
        item_discount: itemDiscount,
        discount: extraDiscount,
        total: total,
        payment_method: method,
        cash_amount: cashAmt,
        online_amount: onlineAmt,
        address: address,
        status: data.status || 'paid',
        items: items,
        created_at: nowDate.toISOString(),
      };

      state.invoices.unshift(invoice);
      saveState(state);
      return invoice;
    },

    deleteInvoice: function (id) {
      const state = loadState();
      const numId = Number(id);
      const target = state.invoices.find(function (i) { return Number(i.id) === numId; });
      // Restore sold product stock when deleting an invoice
      if (target && Array.isArray(target.items)) {
        target.items.forEach(function (it) {
          if (it.type === 'product') {
            const prod = state.products.find(function (p) { return Number(p.id) === Number(it.ref_id); });
            if (prod) prod.stock = Number(prod.stock || 0) + Number(it.quantity || 1);
          }
        });
      }
      state.invoices = state.invoices.filter(function (i) { return Number(i.id) !== numId; });
      saveState(state);
    },

    // ── Employees, Roles & Attendance ──
    getEmployees: function () {
      return loadState().employees;
    },

    saveEmployee: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.employees.findIndex(function (e) { return Number(e.id) === Number(data.id); });
        if (idx >= 0) {
          state.employees[idx] = Object.assign({}, state.employees[idx], data, {
            id: Number(data.id),
            salary: Number(data.salary || 0),
          });
          saveState(state);
          return state.employees[idx];
        }
      }
      const record = {
        id: nextId(state, 'employees'),
        name: String(data.name || '').trim(),
        role: String(data.role || 'Staff').trim(),
        phone: String(data.phone || '').trim(),
        salary: Number(data.salary || 0),
        status: data.status || 'active',
        created_at: new Date().toISOString(),
      };
      state.employees.unshift(record);
      saveState(state);
      return record;
    },

    deleteEmployee: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.employees = state.employees.filter(function (e) { return Number(e.id) !== numId; });
      state.attendance = state.attendance.filter(function (a) { return Number(a.employee_id) !== numId; });
      saveState(state);
    },

    getEmployeeRoles: function () {
      return loadState().employee_roles;
    },

    addEmployeeRole: function (name) {
      const clean = String(name || '').trim();
      if (!clean) return;
      const state = loadState();
      if (!state.employee_roles.includes(clean)) {
        state.employee_roles.push(clean);
        saveState(state);
      }
    },

    deleteEmployeeRole: function (name) {
      const state = loadState();
      state.employee_roles = state.employee_roles.filter(function (r) { return r !== name; });
      saveState(state);
    },

    getAttendance: function () {
      return loadState().attendance;
    },

    markAttendance: function (employeeId, dateStr, status) {
      const state = loadState();
      const eid = Number(employeeId);
      const d = dateStr || todayISO();
      const existing = state.attendance.find(function (a) {
        return Number(a.employee_id) === eid && a.date === d;
      });
      if (existing) {
        existing.status = status;
      } else {
        state.attendance.unshift({
          id: nextId(state, 'attendance'),
          employee_id: eid,
          date: d,
          status: status,
          created_at: new Date().toISOString(),
        });
      }
      saveState(state);
    },

    payEmployeeSalary: function (employeeId, monthStr) {
      const state = loadState();
      const emp = state.employees.find(function (e) { return Number(e.id) === Number(employeeId); });
      if (!emp) return null;
      const targetMonth = monthStr || monthISO();
      const title = `Salary - ${emp.name}`;
      const alreadyPaid = state.expenses.some(function (ex) {
        return ex.category === 'Salary' && ex.title === title && String(ex.date).slice(0, 7) === targetMonth;
      });
      if (alreadyPaid) return null;
      const payDate = targetMonth === monthISO() ? todayISO() : `${targetMonth}-28`;
      const nowDate = new Date();
      const expense = {
        id: nextId(state, 'expenses'),
        title: title,
        amount: Number(emp.salary || 0),
        category: 'Salary',
        date: payDate,
        time: nowTime24(nowDate),
        created_at: nowDate.toISOString(),
      };
      state.expenses.unshift(expense);
      saveState(state);
      return expense;
    },

    // ── Expenses & Categories ──
    getExpenses: function () {
      return loadState().expenses;
    },

    saveExpense: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.expenses.findIndex(function (e) { return Number(e.id) === Number(data.id); });
        if (idx >= 0) {
          const prev = state.expenses[idx];
          state.expenses[idx] = Object.assign({}, prev, data, {
            id: Number(data.id),
            amount: Number(data.amount || 0),
            time: data.time || prev.time || extractTime24('', prev.created_at) || nowTime24(),
          });
          saveState(state);
          return state.expenses[idx];
        }
      }
      const nowDate = new Date();
      const record = {
        id: nextId(state, 'expenses'),
        title: String(data.title || '').trim(),
        amount: Number(data.amount || 0),
        category: String(data.category || 'General').trim(),
        date: data.date || todayISO(),
        time: data.time || nowTime24(nowDate),
        created_at: nowDate.toISOString(),
      };
      state.expenses.unshift(record);
      saveState(state);
      return record;
    },

    deleteExpense: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.expenses = state.expenses.filter(function (e) { return Number(e.id) !== numId; });
      saveState(state);
    },

    getExpenseCategories: function () {
      return loadState().expense_categories;
    },

    addExpenseCategory: function (name) {
      const clean = String(name || '').trim();
      if (!clean) return;
      const state = loadState();
      if (!state.expense_categories.includes(clean)) {
        state.expense_categories.push(clean);
        saveState(state);
      }
    },

    deleteExpenseCategory: function (name) {
      const state = loadState();
      state.expense_categories = state.expense_categories.filter(function (c) { return c !== name; });
      saveState(state);
    },

    // ── Managed Categories API (Products, Services/Treatments, Blogs) ──
    getCategories: function (kind) {
      const state = loadState();
      const cfg = kind === 'service'
        ? { listKey: 'service_departments', itemKey: 'services', field: 'department', fallback: ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin Rejuvenation', 'Hair Restoration', 'Injectables'] }
        : kind === 'blog'
          ? { listKey: 'blog_categories', itemKey: 'blogs', field: 'category', fallback: ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin & Hair Restoration', 'Barrier & Skincare', 'Injectables'] }
          : { listKey: 'product_categories', itemKey: 'products', field: 'category', fallback: ['Sun Protection', 'Serums', 'Barrier Care', 'Cleansers', 'Sets & Duos', 'Minis & Travel'] };
      const list = Array.isArray(state[cfg.listKey]) ? state[cfg.listKey].slice() : cfg.fallback.slice();
      (state[cfg.itemKey] || []).forEach(function (item) {
        const v = item && String(item[cfg.field] || '').trim();
        if (v && !list.some(function (x) { return x.toLowerCase() === v.toLowerCase(); })) list.push(v);
      });
      return list;
    },

    countCategoryUsage: function (kind, name) {
      const state = loadState();
      const target = String(name || '').trim().toLowerCase();
      const itemKey = kind === 'service' ? 'services' : (kind === 'blog' ? 'blogs' : 'products');
      const field = kind === 'service' ? 'department' : 'category';
      return (state[itemKey] || []).filter(function (item) {
        return item && String(item[field] || '').trim().toLowerCase() === target;
      }).length;
    },

    addCategory: function (kind, name) {
      const clean = String(name || '').trim();
      if (!clean) return false;
      const state = loadState();
      const listKey = kind === 'service' ? 'service_departments' : (kind === 'blog' ? 'blog_categories' : 'product_categories');
      if (!Array.isArray(state[listKey])) state[listKey] = [];
      if (state[listKey].some(function (x) { return String(x).toLowerCase() === clean.toLowerCase(); })) return false;
      state[listKey].push(clean);
      saveState(state);
      return true;
    },

    renameCategory: function (kind, oldName, newName) {
      const from = String(oldName || '').trim();
      const to = String(newName || '').trim();
      if (!from || !to || from === to) return 0;
      const state = loadState();
      const listKey = kind === 'service' ? 'service_departments' : (kind === 'blog' ? 'blog_categories' : 'product_categories');
      const itemKey = kind === 'service' ? 'services' : (kind === 'blog' ? 'blogs' : 'products');
      const field = kind === 'service' ? 'department' : 'category';
      if (!Array.isArray(state[listKey])) state[listKey] = [];
      const idx = state[listKey].findIndex(function (x) { return String(x).toLowerCase() === from.toLowerCase(); });
      if (idx >= 0) state[listKey][idx] = to;
      else if (!state[listKey].includes(to)) state[listKey].push(to);
      // Remove duplicate if renaming onto an existing label
      const seen = new Set();
      state[listKey] = state[listKey].filter(function (x) {
        const k = String(x).toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      let updated = 0;
      (state[itemKey] || []).forEach(function (item) {
        if (item && String(item[field] || '').trim().toLowerCase() === from.toLowerCase()) {
          item[field] = to;
          updated++;
        }
      });
      saveState(state);
      return updated;
    },

    deleteCategory: function (kind, name) {
      const target = String(name || '').trim().toLowerCase();
      const state = loadState();
      const listKey = kind === 'service' ? 'service_departments' : (kind === 'blog' ? 'blog_categories' : 'product_categories');
      if (!Array.isArray(state[listKey])) state[listKey] = [];
      state[listKey] = state[listKey].filter(function (x) { return String(x).toLowerCase() !== target; });
      saveState(state);
    },

    // ── Backup / Restore / Reset / Cloud Sync ──
    // ── Reviews & Customer Testimonials API ──
    getReviews: function (approvedOnly) {
      const list = (loadState().reviews || []).slice().sort(function (a, b) {
        return String(b.created_at || b.date || '').localeCompare(String(a.created_at || a.date || '')) || (Number(b.id) - Number(a.id));
      });
      return approvedOnly ? list.filter(function (r) { return r.status === 'approved'; }) : list;
    },

    addReview: function (data) {
      const state = loadState();
      if (!Array.isArray(state.reviews)) state.reviews = [];
      const id = nextId(state, 'reviews');
      const rating = Math.max(1, Math.min(5, Number(data.rating || 5)));
      const record = {
        id: id,
        name: String(data.name || 'Verified Patient').trim(),
        email: String(data.email || '').trim().toLowerCase(),
        type: data.type === 'product' ? 'product' : 'service',
        scope: data.scope === 'order' ? 'order' : 'clinic',
        order_number: String(data.order_number || '').trim(),
        target: String(data.target || 'Aesthetic Aura Clinic').trim(),
        rating: rating,
        comment: String(data.comment || '').trim(),
        date: todayISO(),
        status: data.status || 'approved',
        created_at: new Date().toISOString(),
      };
      state.reviews.unshift(record);
      saveState(state);
      return record;
    },

    updateReviewStatus: function (id, status) {
      const state = loadState();
      const rev = (state.reviews || []).find(function (r) { return Number(r.id) === Number(id); });
      if (!rev) return null;
      rev.status = status;
      saveState(state);
      return rev;
    },

    deleteReview: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.reviews = (state.reviews || []).filter(function (r) { return Number(r.id) !== numId; });
      saveState(state);
    },

    // ── Unified Patients & Online Shop Customers Directory ──
    getUnifiedCustomers: function () {
      const state = loadState();
      const patients = state.patients || [];
      const orders = state.orders || [];
      const sessions = state.sessions || [];
      const invoices = state.invoices || [];
      const appointments = state.appointments || [];

      const map = new Map();
      function keyFor(phone, email, name) {
        const cleanP = normalizePhone(phone);
        if (cleanP.length >= 9) return 'p:' + cleanP.slice(-9);
        const cleanE = String(email || '').trim().toLowerCase();
        if (cleanE) return 'e:' + cleanE;
        return 'n:' + String(name || 'guest').trim().toLowerCase();
      }

      patients.forEach(function (p) {
        const k = keyFor(p.phone, p.email, p.name);
        const pSess = sessions.filter(function (s) { return Number(s.patient_id) === Number(p.id); });
        const pApps = appointments.filter(function (a) { return Number(a.patient_id) === Number(p.id); });
        const pInv = invoices.filter(function (i) { return Number(i.patient_id) === Number(p.id); });
        const hasSvc = pSess.length > 0 || pApps.length > 0 || pInv.some(function (i) { return (i.items || []).some(function (it) { return it.type !== 'product'; }); });
        const hasPosProd = pInv.some(function (i) { return (i.items || []).some(function (it) { return it.type === 'product'; }); });
        const spent = pInv.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
        map.set(k, {
          patient_id: p.id,
          is_patient: true,
          name: p.name,
          phone: p.phone || '',
          email: p.email || '',
          address: p.address || '',
          age: p.age || '',
          blood_group: p.blood_group || '',
          laser: p.laser || '',
          medical_history: p.medical_history || '',
          created_at: p.created_at || '',
          sessions_count: pSess.length,
          apps_count: pApps.length,
          bills_count: pInv.length,
          orders_count: 0,
          bought_services: hasSvc || (!hasPosProd),
          bought_products: hasPosProd,
          total_spent: spent,
          purchased_items: pInv.flatMap(function (i) { return (i.items || []).map(function (it) { return it.name; }); }),
        });
      });

      orders.forEach(function (o) {
        if (o.status === 'cancelled') return;
        const k = keyFor(o.customer_phone, o.email, o.customer_name);
        const orderPaid = Number(o.total || 0);
        if (map.has(k)) {
          const ex = map.get(k);
          ex.orders_count += 1;
          ex.bought_products = true;
          ex.total_spent += orderPaid;
          if (!ex.email && o.email) ex.email = o.email;
          if (!ex.address && o.address) ex.address = `${o.address}${o.city ? ', ' + o.city : ''}`;
          ex.purchased_items = ex.purchased_items.concat((o.items || []).map(function (it) { return it.name; }));
        } else {
          map.set(k, {
            patient_id: null,
            is_patient: false,
            name: o.customer_name || 'Online Customer',
            phone: o.customer_phone || '',
            email: o.email || '',
            address: `${o.address || ''}${o.city ? ', ' + o.city : ''}`,
            age: '',
            blood_group: '',
            laser: '',
            medical_history: '',
            created_at: o.created_at || o.date || '',
            sessions_count: 0,
            apps_count: 0,
            bills_count: 0,
            orders_count: 1,
            bought_services: false,
            bought_products: true,
            total_spent: orderPaid,
            purchased_items: (o.items || []).map(function (it) { return it.name; }),
          });
        }
      });

      return Array.from(map.values()).sort(function (a, b) {
        return String(b.created_at || '').localeCompare(String(a.created_at || ''));
      });
    },

    exportBackupJSON: function () {
      return JSON.stringify(loadState(), null, 2);
    },

    importBackupJSON: function (jsonText) {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.patients)) {
        throw new Error('Invalid Aesthetic Aura backup file.');
      }
      saveState(parsed);
      return parsed;
    },

    resetToFreshClinic: function () {
      const currentSettings = loadState().settings;
      const currentBlogs = loadState().blogs || defaultBlogs();
      const fresh = {
        version: 4,
        updatedAt: new Date().toISOString(),
        nextIds: { patients: 1, doctors: 2, services: 15, appointments: 1, sessions: 1, products: 1, orders: 1, invoices: 1, employees: 1, expenses: 1, attendance: 1, blogs: currentBlogs.length + 1 },
        settings: currentSettings,
        doctors: defaultDoctors(),
        services: defaultServices(),
        products: [],
        orders: [],
        blogs: currentBlogs,
        expense_categories: ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'],
        employee_roles: ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'],
        patients: [],
        appointments: [],
        sessions: [],
        invoices: [],
        employees: [],
        attendance: [],
        expenses: [],
      };
      saveState(fresh);
      return fresh;
    },

    restoreDemoData: function () {
      const currentSettings = loadState().settings;
      const seed = createSeedState();
      seed.settings = Object.assign(seed.settings, {
        admin_password: currentSettings.admin_password,
        action_password: currentSettings.action_password,
        supabase_url: currentSettings.supabase_url,
        supabase_key: currentSettings.supabase_key,
      });
      saveState(seed);
      return seed;
    },

    pushToSupabase: pushToSupabase,
    pullFromSupabase: pullFromSupabase,

    formatPhone: formatPhonePK,
    isValidPhone: isValidPhonePK,
  };

  // ── Global 11-digit Pakistani phone formatter (0300-0000000) ──
  function normalizePhoneDigits(val) {
    let digits = String(val || '').replace(/\D/g, '');
    if (digits.startsWith('92') && digits.length >= 12) {
      digits = '0' + digits.slice(2);
    }
    return digits.slice(0, 11);
  }

  function formatPhonePK(val) {
    const digits = normalizePhoneDigits(val);
    if (digits.length > 4) {
      return digits.slice(0, 4) + '-' + digits.slice(4);
    }
    return digits;
  }

  function isValidPhonePK(val) {
    return /^\d{4}-\d{7}$/.test(formatPhonePK(val));
  }

  var PHONE_INPUT_SELECTOR = 'input[type="tel"], input[name="phone"], input[name="customer_phone"], input[name="new_pat_phone"], input[name="mobile"], input[data-phone-format]';

  function applyPhoneMask(input) {
    if (!input || input.tagName !== 'INPUT') return;
    if (input.getAttribute('maxlength') !== '12') input.setAttribute('maxlength', '12');
    if (input.getAttribute('inputmode') !== 'numeric') input.setAttribute('inputmode', 'numeric');
    if (!input.getAttribute('pattern')) input.setAttribute('pattern', '[0-9]{4}-[0-9]{7}');

    const raw = input.value;
    const formatted = formatPhonePK(raw);
    if (raw !== formatted) {
      const prevPos = input.selectionStart;
      const digitsBefore = raw.slice(0, prevPos || 0).replace(/\D/g, '').length;
      input.value = formatted;
      if (typeof prevPos === 'number' && input.setSelectionRange) {
        let newPos = digitsBefore;
        if (digitsBefore > 4) newPos += 1;
        newPos = Math.min(newPos, formatted.length);
        try { input.setSelectionRange(newPos, newPos); } catch (e) {}
      }
    }
    if (formatted.length > 0 && !isValidPhonePK(formatted)) {
      input.setCustomValidity('Please enter a valid 11-digit phone number.');
    } else {
      input.setCustomValidity('');
    }
  }

  document.addEventListener('input', function (ev) {
    const t = ev.target;
    if (t && t.matches && t.matches(PHONE_INPUT_SELECTOR)) {
      applyPhoneMask(t);
    }
  }, true);

  document.addEventListener('blur', function (ev) {
    const t = ev.target;
    if (t && t.matches && t.matches(PHONE_INPUT_SELECTOR)) {
      applyPhoneMask(t);
    }
  }, true);

  document.addEventListener('focusin', function (ev) {
    const t = ev.target;
    if (t && t.matches && t.matches(PHONE_INPUT_SELECTOR)) {
      if (t.getAttribute('maxlength') !== '12') t.setAttribute('maxlength', '12');
      if (t.getAttribute('inputmode') !== 'numeric') t.setAttribute('inputmode', 'numeric');
    }
  }, true);

  window.addEventListener('storage', function (ev) {
    if (ev.key === STORAGE_KEY) {
      window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { source: 'storage' } }));
    }
  });

  global.ClinicDB = ClinicDB;
})(window);
