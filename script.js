/* ==========================================================================
   RAPIDO APP CLONE - COMPLETE APPLICATION LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // --- 1. STATE & PERSISTENCE ---
  const state = {
    theme: localStorage.getItem('rapido_theme') || 'dark',
    soundEnabled: JSON.parse(localStorage.getItem('rapido_sound') ?? 'true'),
    walletBalance: parseFloat(localStorage.getItem('rapido_wallet') || '250.00'),
    activeService: 'ride', // 'ride' or 'parcel'
    selectedVehicleType: 'bike', // 'bike', 'auto', 'cab'
    selectedPaymentMethod: 'wallet', // 'wallet', 'upi', 'cash'
    appliedCoupon: null, // { code: 'RAPIDO50', discountType: 'percent', val: 50, max: 40 }
    insuranceApplied: true,
    
    // Ride Locations
    pickup: {
      name: 'MG Road Metro Station',
      lat: 12.9756,
      lng: 77.6066
    },
    drop: {
      name: 'Indiranagar 100ft Road',
      lat: 12.9784,
      lng: 77.6408
    },

    // Current Ride Session
    activeRide: null, // Stores active ride object when booked
    rideStep: 'IDLE', // 'IDLE', 'SEARCHING', 'CAPTAIN_ASSIGNED', 'IN_TRANSIT', 'COMPLETED'
    liveRideInterval: null,

    // Captain Mode State
    captain: {
      isOnline: false,
      dailyEarnings: parseFloat(localStorage.getItem('rapido_captain_earnings') || '1240.00'),
      tripsCount: parseInt(localStorage.getItem('rapido_captain_trips') || '12'),
      requestTimer: null,
      currentJob: null
    },

    // Ride History
    history: JSON.parse(localStorage.getItem('rapido_history') || '[]')
  };

  // Popular Hotspot Locations Database
  const LOCATIONS_DB = [
    { name: 'MG Road Metro Station', area: 'Central Bengaluru', lat: 12.9756, lng: 77.6066, icon: 'fa-train-subway' },
    { name: 'Indiranagar 100ft Road', area: 'East Bengaluru', lat: 12.9784, lng: 77.6408, icon: 'fa-utensils' },
    { name: 'Manyata Tech Park', area: 'Nagavara', lat: 13.0456, lng: 77.6200, icon: 'fa-building' },
    { name: 'Koramangala 5th Block', area: 'South Bengaluru', lat: 12.9345, lng: 77.6243, icon: 'fa-bag-shopping' },
    { name: 'Kempegowda Int. Airport', area: 'Devanahalli', lat: 13.1986, lng: 77.7066, icon: 'fa-plane' },
    { name: 'HSR Layout Sector 1', area: 'South Bengaluru', lat: 12.9121, lng: 77.6445, icon: 'fa-house' },
    { name: 'Whitefield ITPL', area: 'East Bengaluru', lat: 12.9863, lng: 77.7337, icon: 'fa-laptop-code' },
    { name: 'Electronic City Phase 1', area: 'South Bengaluru', lat: 12.8452, lng: 77.6602, icon: 'fa-microchip' },
    { name: 'Cubbon Park Metro', area: 'Central Bengaluru', lat: 12.9738, lng: 77.5932, icon: 'fa-tree' },
    { name: 'Forum Mall Koramangala', area: 'Koramangala', lat: 12.9348, lng: 77.6111, icon: 'fa-store' }
  ];

  // Pre-configured Captain Profiles for Simulation
  const CAPTAINS_LIST = [
    { name: 'Vikram Singh', phone: '+91 98765 43210', photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', vehicle: 'Honda Shine • KA 01 ET 4829', rating: '4.95' },
    { name: 'Ramesh Kumar', phone: '+91 98221 11009', photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', vehicle: 'Bajaj Pulsar 150 • KA 05 MC 1902', rating: '4.88' },
    { name: 'Deepak Verma', phone: '+91 97112 88765', photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80', vehicle: 'TVS Apache • KA 03 H 7721', rating: '4.92' },
    { name: 'Suresh Patil', phone: '+91 99443 66120', photo: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80', vehicle: 'Bajaj Auto RE • KA 04 EA 3311', rating: '4.90' }
  ];

  // --- 2. DOM ELEMENTS CACHE ---
  const elements = {
    // Mode switcher
    btnPassengerMode: document.getElementById('btn-passenger-mode'),
    btnCaptainMode: document.getElementById('btn-captain-mode'),
    passengerView: document.getElementById('passenger-view'),
    captainView: document.getElementById('captain-view'),

    // Nav Controls
    navWalletBalance: document.getElementById('nav-wallet-balance'),
    walletTriggerBtn: document.getElementById('wallet-trigger-btn'),
    historyTriggerBtn: document.getElementById('history-trigger-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    themeIcon: document.getElementById('theme-icon'),
    soundToggleBtn: document.getElementById('sound-toggle-btn'),

    // Passenger Inputs
    pickupInput: document.getElementById('pickup-input'),
    dropInput: document.getElementById('drop-input'),
    pickupSearchBtn: document.getElementById('pickup-search-btn'),
    dropSearchBtn: document.getElementById('drop-search-btn'),
    serviceTabs: document.querySelectorAll('.service-tab'),
    rideBookingCard: document.getElementById('ride-booking-card'),
    parcelBookingCard: document.getElementById('parcel-booking-card'),
    vehicleCards: document.querySelectorAll('.vehicle-card'),
    priceBike: document.getElementById('price-bike'),
    priceAuto: document.getElementById('price-auto'),
    priceCab: document.getElementById('price-cab'),
    etaBike: document.getElementById('eta-bike'),
    etaAuto: document.getElementById('eta-auto'),
    etaCab: document.getElementById('eta-cab'),
    parcelPriceAmount: document.getElementById('parcel-price-amount'),
    promoTriggerBox: document.getElementById('promo-trigger-box'),
    activePromoText: document.getElementById('active-promo-text'),
    safetyInsuranceCheck: document.getElementById('safety-insurance-check'),
    btnRequestRide: document.getElementById('btn-request-ride'),
    btnRequestParcel: document.getElementById('btn-request-parcel'),
    recenterBtn: document.getElementById('recenter-btn'),

    // Active Ride Panel
    activeRidePanel: document.getElementById('active-ride-panel'),
    rideStateSearching: document.getElementById('ride-state-searching'),
    rideStateActive: document.getElementById('ride-state-active'),
    cancelSearchingBtn: document.getElementById('cancel-searching-btn'),
    cancelActiveRideBtn: document.getElementById('cancel-active-ride-btn'),
    captainPhoto: document.getElementById('captain-photo'),
    captainName: document.getElementById('captain-name'),
    captainVehicle: document.getElementById('captain-vehicle'),
    captainRating: document.getElementById('captain-rating'),
    rideOtpCode: document.getElementById('ride-otp-code'),
    liveRideStatusText: document.getElementById('live-ride-status-text'),
    liveEtaCountdown: document.getElementById('live-eta-countdown'),
    liveSpeedVal: document.getElementById('live-speed-val'),
    sosBtn: document.getElementById('sos-btn'),
    shareRideBtn: document.getElementById('share-ride-btn'),
    
    // Captain View
    captainOnlineCheckbox: document.getElementById('captain-online-checkbox'),
    toggleStatusText: document.getElementById('toggle-status-text'),
    onlineDot: document.getElementById('online-dot'),
    captainDailyEarnings: document.getElementById('captain-daily-earnings'),
    captainTripsCount: document.getElementById('captain-trips-count'),
    captainOfflineState: document.getElementById('captain-offline-state'),
    captainWaitingState: document.getElementById('captain-waiting-state'),
    captainIncomingRequest: document.getElementById('captain-incoming-request'),
    captainActiveJob: document.getElementById('captain-active-job'),
    requestCountdownNum: document.getElementById('request-countdown-num'),
    reqFareVal: document.getElementById('req-fare-val'),
    reqDistVal: document.getElementById('req-dist-val'),
    reqPickupLoc: document.getElementById('req-pickup-loc'),
    reqDropLoc: document.getElementById('req-drop-loc'),
    captainAcceptBtn: document.getElementById('captain-accept-btn'),
    captainRejectBtn: document.getElementById('captain-reject-btn'),
    captainJobPhase: document.getElementById('captain-job-phase'),
    jobRiderName: document.getElementById('job-rider-name'),
    captainOtpInput: document.getElementById('captain-otp-input'),
    verifyOtpBtn: document.getElementById('verify-otp-btn'),
    captainCompleteJobBtn: document.getElementById('captain-complete-job-btn'),

    // Modals
    locationModal: document.getElementById('location-modal'),
    locationModalTitle: document.getElementById('location-modal-title'),
    closeLocationModal: document.getElementById('close-location-modal'),
    locationModalSearch: document.getElementById('location-modal-search'),
    locationResultsList: document.getElementById('location-results-list'),
    useCurrentLocationBtn: document.getElementById('use-current-location-btn'),

    promoModal: document.getElementById('promo-modal'),
    closePromoModal: document.getElementById('close-promo-modal'),
    couponCodeInput: document.getElementById('coupon-code-input'),
    btnApplyCoupon: document.getElementById('btn-apply-coupon'),

    walletModal: document.getElementById('wallet-modal'),
    closeWalletModal: document.getElementById('close-wallet-modal'),
    modalWalletBalance: document.getElementById('modal-wallet-balance'),
    btnAddMoney: document.getElementById('btn-add-money'),

    historyModal: document.getElementById('history-modal'),
    closeHistoryModal: document.getElementById('close-history-modal'),
    tripsHistoryList: document.getElementById('trips-history-list'),

    ratingModal: document.getElementById('rating-modal'),
    closeRatingModal: document.getElementById('close-rating-modal'),
    finalPaidAmount: document.getElementById('final-paid-amount'),
    btnSubmitFeedback: document.getElementById('btn-submit-feedback'),

    sosModal: document.getElementById('sos-modal'),
    closeSosModal: document.getElementById('close-sos-modal'),
    call112Btn: document.getElementById('call-112-btn'),
    alertContactsBtn: document.getElementById('alert-contacts-btn'),

    toastContainer: document.getElementById('toast-container')
  };

  // Target Location Selector Field being edited ('pickup' or 'drop')
  let activeTargetLocationField = 'drop';

  // --- 3. AUDIO SOUND SYNTHESIZER (WEB AUDIO API) ---
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function playSound(type) {
    if (!state.soundEnabled) return;
    try {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      const now = audioCtx.currentTime;

      if (type === 'beep') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'success') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'alert') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.setValueAtTime(400, now + 0.1);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } catch (e) {
      console.log('Audio playback error', e);
    }
  }

  // --- 4. LEAFLET MAP INITIALIZATION & VEHICLE MARKERS ---
  let map, pickupMarker, dropMarker, routePolyline, captainLiveMarker;
  let nearbyVehicleMarkers = [];

  function initMap() {
    // Center initially at MG Road Metro Station
    const defaultLat = state.pickup.lat;
    const defaultLng = state.pickup.lng;

    map = L.map('map', {
      zoomControl: false,
      attributionControl: false
    }).setView([defaultLat, defaultLng], 14);

    // Dark Map Tile Layer (CartoDB Dark Matter)
    const mapTileUrl = state.theme === 'dark'
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    L.tileLayer(mapTileUrl, {
      maxZoom: 19,
      subdomains: 'abcd'
    }).addTo(map);

    // Initial Pickup & Drop Icons
    updateMapMarkers();
    spawnNearbyDrivers();
  }

  function createCustomIcon(className, iconHtml) {
    return L.divIcon({
      className: 'custom-leaflet-marker',
      html: `<div class="${className}">${iconHtml}</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });
  }

  function updateMapMarkers() {
    if (!map) return;

    // Pickup Marker
    if (pickupMarker) map.removeLayer(pickupMarker);
    const pickupIcon = createCustomIcon('marker-pin-pickup', '<i class="fa-solid fa-circle-dot"></i>');
    pickupMarker = L.marker([state.pickup.lat, state.pickup.lng], { icon: pickupIcon }).addTo(map);
    pickupMarker.bindPopup(`<b>Pickup:</b> ${state.pickup.name}`);

    // Drop Marker
    if (dropMarker) map.removeLayer(dropMarker);
    const dropIcon = createCustomIcon('marker-pin-drop', '<i class="fa-solid fa-location-dot"></i>');
    dropMarker = L.marker([state.drop.lat, state.drop.lng], { icon: dropIcon }).addTo(map);
    dropMarker.bindPopup(`<b>Drop:</b> ${state.drop.name}`);

    // Draw Animated Route Polyline
    drawRoutePolyline();
  }

  function drawRoutePolyline() {
    if (routePolyline) map.removeLayer(routePolyline);

    const latlngs = [
      [state.pickup.lat, state.pickup.lng],
      [state.drop.lat, state.drop.lng]
    ];

    routePolyline = L.polyline(latlngs, {
      color: '#FFC107',
      weight: 5,
      opacity: 0.8,
      dashArray: '10, 10',
      lineCap: 'round'
    }).addTo(map);

    // Fit map bounds to show both pickup and drop
    const bounds = L.latLngBounds(latlngs);
    map.fitBounds(bounds, { padding: [60, 60] });
  }

  function spawnNearbyDrivers() {
    // Clear old nearby drivers
    nearbyVehicleMarkers.forEach(m => map.removeLayer(m));
    nearbyVehicleMarkers = [];

    // Create 4-5 random nearby vehicle markers around pickup location
    const baseLat = state.pickup.lat;
    const baseLng = state.pickup.lng;

    const vehicleIcons = [
      '<i class="fa-solid fa-motorcycle"></i>',
      '<i class="fa-solid fa-motorcycle"></i>',
      '<i class="fa-solid fa-taxi"></i>',
      '<i class="fa-solid fa-car"></i>'
    ];

    vehicleIcons.forEach((iconHtml, idx) => {
      // Offset position slightly
      const offsetLat = (Math.random() - 0.5) * 0.015;
      const offsetLng = (Math.random() - 0.5) * 0.015;
      const driverLat = baseLat + offsetLat;
      const driverLng = baseLng + offsetLng;

      const driverIcon = createCustomIcon('marker-vehicle-icon', iconHtml);
      const marker = L.marker([driverLat, driverLng], { icon: driverIcon }).addTo(map);
      nearbyVehicleMarkers.push(marker);
    });
  }

  // --- 5. FARE & DISTANCE CALCULATION ENGINE ---
  function calculateDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const dist = R * c;
    return Math.max(1.2, parseFloat(dist.toFixed(1))); // Min distance 1.2 km
  }

  function updateFareEstimates() {
    const dist = calculateDistanceKm(
      state.pickup.lat, state.pickup.lng,
      state.drop.lat, state.drop.lng
    );

    // Pricing Formulas
    const bikeFare = Math.round(15 + (dist * 8));
    const autoFare = Math.round(25 + (dist * 12));
    const cabFare = Math.round(50 + (dist * 18));
    const parcelFare = Math.round(20 + (dist * 10));

    // Update UI Prices
    elements.priceBike.textContent = `₹${applyDiscount(bikeFare)}`;
    elements.priceAuto.textContent = `₹${applyDiscount(autoFare)}`;
    elements.priceCab.textContent = `₹${applyDiscount(cabFare)}`;
    elements.parcelPriceAmount.textContent = `₹${applyDiscount(parcelFare)}`;

    document.getElementById('strike-bike').textContent = `₹${Math.round(bikeFare * 1.3)}`;
    document.getElementById('strike-auto').textContent = `₹${Math.round(autoFare * 1.3)}`;
    document.getElementById('strike-cab').textContent = `₹${Math.round(cabFare * 1.3)}`;

    // ETAs
    elements.etaBike.textContent = `${Math.max(2, Math.round(dist * 1.5))} mins away`;
    elements.etaAuto.textContent = `${Math.max(3, Math.round(dist * 1.8))} mins away`;
    elements.etaCab.textContent = `${Math.max(4, Math.round(dist * 2.2))} mins away`;

    // Render pickup & drop inputs
    elements.pickupInput.value = state.pickup.name;
    elements.dropInput.value = state.drop.name;
  }

  function applyDiscount(rawAmount) {
    let finalAmt = rawAmount;
    if (state.appliedCoupon) {
      if (state.appliedCoupon.code === 'RAPIDO50') {
        const disc = Math.min(rawAmount * 0.5, 40);
        finalAmt -= disc;
      } else if (state.appliedCoupon.code === 'FREERIDE') {
        finalAmt = Math.max(10, finalAmt - 30);
      } else if (state.appliedCoupon.code === 'SAVEMORE') {
        finalAmt *= 0.8;
      }
    }
    if (state.insuranceApplied) {
      finalAmt += 2;
    }
    return Math.round(finalAmt);
  }

  function getSelectedVehicleFare() {
    const dist = calculateDistanceKm(
      state.pickup.lat, state.pickup.lng,
      state.drop.lat, state.drop.lng
    );

    let base = 15;
    let perKm = 8;
    if (state.selectedVehicleType === 'auto') { base = 25; perKm = 12; }
    if (state.selectedVehicleType === 'cab') { base = 50; perKm = 18; }
    if (state.activeService === 'parcel') { base = 20; perKm = 10; }

    const raw = Math.round(base + (dist * perKm));
    return applyDiscount(raw);
  }

  // --- 6. RIDE BOOKING & LIVE TRACKING FLOW ---
  function startRideBooking() {
    const fare = getSelectedVehicleFare();
    if (state.selectedPaymentMethod === 'wallet' && state.walletBalance < fare) {
      showToast('Insufficient wallet balance! Please add funds.', 'error');
      openModal(elements.walletModal);
      return;
    }

    // Set Active Ride Session Data
    const assignedCaptain = CAPTAINS_LIST[Math.floor(Math.random() * CAPTAINS_LIST.length)];
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    state.activeRide = {
      id: 'RAP-' + Math.floor(100000 + Math.random() * 900000),
      service: state.activeService,
      vehicleType: state.selectedVehicleType,
      fare: fare,
      otp: otp,
      captain: assignedCaptain,
      pickup: { ...state.pickup },
      drop: { ...state.drop },
      date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    };

    // UI State -> Searching
    state.rideStep = 'SEARCHING';
    elements.rideBookingCard.classList.add('hidden');
    elements.parcelBookingCard.classList.add('hidden');
    elements.activeRidePanel.classList.remove('hidden');
    elements.rideStateSearching.classList.remove('hidden');
    elements.rideStateActive.classList.add('hidden');

    playSound('beep');

    // Simulate Captain Matching in 3.5 seconds
    setTimeout(() => {
      if (state.rideStep === 'SEARCHING') {
        captainMatched();
      }
    }, 3500);
  }

  function captainMatched() {
    state.rideStep = 'CAPTAIN_ASSIGNED';
    playSound('success');

    elements.rideStateSearching.classList.add('hidden');
    elements.rideStateActive.classList.remove('hidden');

    // Populate Captain UI Details
    const ride = state.activeRide;
    elements.captainPhoto.src = ride.captain.photo;
    elements.captainName.textContent = ride.captain.name;
    elements.captainVehicle.textContent = ride.captain.vehicle;
    elements.captainRating.textContent = ride.captain.rating;
    elements.rideOtpCode.textContent = ride.otp;

    showToast(`Captain ${ride.captain.name} assigned! OTP: ${ride.otp}`, 'success');

    // Live Tracking Simulation
    startLiveTrackingSimulation();
  }

  function startLiveTrackingSimulation() {
    let progress = 0; // 0 to 100%
    const ride = state.activeRide;

    // Create Captain Marker on Map starting near pickup
    if (captainLiveMarker) map.removeLayer(captainLiveMarker);

    const vehicleIconHtml = ride.vehicleType === 'auto' ? '<i class="fa-solid fa-taxi"></i>' :
      ride.vehicleType === 'cab' ? '<i class="fa-solid fa-car"></i>' : '<i class="fa-solid fa-motorcycle"></i>';
    
    const cIcon = createCustomIcon('marker-vehicle-icon', vehicleIconHtml);
    
    // Start slightly offset from pickup
    let currentLat = ride.pickup.lat - 0.005;
    let currentLng = ride.pickup.lng - 0.005;

    captainLiveMarker = L.marker([currentLat, currentLng], { icon: cIcon }).addTo(map);

    // Update Progress Step Badges
    document.getElementById('step-matched').classList.add('active');
    document.getElementById('step-arriving').classList.add('active');
    document.getElementById('line-1').classList.add('active');

    state.liveRideInterval = setInterval(() => {
      progress += 5;

      if (progress < 40) {
        // Phase 1: Arriving at pickup
        elements.liveRideStatusText.textContent = `Captain arriving at pickup location`;
        elements.liveEtaCountdown.textContent = `${Math.ceil((40 - progress) / 10)} mins`;
        elements.liveSpeedVal.textContent = '32 km/h';

        // Move captain marker towards pickup
        const ratio = progress / 40;
        currentLat = (ride.pickup.lat - 0.005) + (ratio * 0.005);
        currentLng = (ride.pickup.lng - 0.005) + (ratio * 0.005);
        captainLiveMarker.setLatLng([currentLat, currentLng]);

      } else if (progress >= 40 && progress < 50) {
        // Phase 2: Arrived at pickup
        elements.liveRideStatusText.textContent = `Captain arrived! Share OTP ${ride.otp}`;
        elements.liveEtaCountdown.textContent = `Arrived`;
        elements.liveSpeedVal.textContent = '0 km/h';
        captainLiveMarker.setLatLng([ride.pickup.lat, ride.pickup.lng]);

        document.getElementById('line-2').classList.add('active');
        document.getElementById('step-transit').classList.add('active');

      } else if (progress >= 50 && progress < 95) {
        // Phase 3: In Transit towards drop
        state.rideStep = 'IN_TRANSIT';
        elements.liveRideStatusText.textContent = `Trip in progress to ${ride.drop.name}`;
        elements.liveEtaCountdown.textContent = `${Math.ceil((95 - progress) / 10)} mins`;
        elements.liveSpeedVal.textContent = '42 km/h';

        const transitRatio = (progress - 50) / 45;
        currentLat = ride.pickup.lat + (transitRatio * (ride.drop.lat - ride.pickup.lat));
        currentLng = ride.pickup.lng + (transitRatio * (ride.drop.lng - ride.pickup.lng));
        captainLiveMarker.setLatLng([currentLat, currentLng]);

        map.panTo([currentLat, currentLng]);

      } else if (progress >= 100) {
        // Phase 4: Reached destination
        clearInterval(state.liveRideInterval);
        completePassengerRide();
      }
    }, 1500);
  }

  function completePassengerRide() {
    state.rideStep = 'COMPLETED';
    playSound('success');

    const ride = state.activeRide;
    
    // Deduct fare from wallet if payment method was wallet
    if (state.selectedPaymentMethod === 'wallet') {
      state.walletBalance = Math.max(0, state.walletBalance - ride.fare);
      updateWalletUI();
    }

    // Save to history
    state.history.unshift(ride);
    localStorage.setItem('rapido_history', JSON.stringify(state.history));

    // Reset UI to idle
    elements.activeRidePanel.classList.add('hidden');
    elements.rideBookingCard.classList.remove('hidden');
    if (captainLiveMarker) map.removeLayer(captainLiveMarker);

    // Open Rating Modal
    elements.finalPaidAmount.textContent = `₹${ride.fare}.00`;
    openModal(elements.ratingModal);
  }

  function cancelCurrentRide() {
    if (state.liveRideInterval) clearInterval(state.liveRideInterval);
    state.rideStep = 'IDLE';
    state.activeRide = null;

    if (captainLiveMarker) map.removeLayer(captainLiveMarker);
    elements.activeRidePanel.classList.add('hidden');
    elements.rideStateSearching.classList.add('hidden');
    elements.rideBookingCard.classList.remove('hidden');

    showToast('Ride cancelled successfully', 'info');
  }

  // --- 7. CAPTAIN (DRIVER) MODE ENGINE ---
  function toggleCaptainOnline(isOnline) {
    state.captain.isOnline = isOnline;
    
    if (isOnline) {
      elements.toggleStatusText.textContent = 'You are ONLINE';
      elements.toggleStatusText.style.color = 'var(--color-accent)';
      elements.onlineDot.classList.add('online');

      elements.captainOfflineState.classList.add('hidden');
      elements.captainWaitingState.classList.remove('hidden');
      elements.captainIncomingRequest.classList.add('hidden');

      showToast('You are now Online! Listening for ride requests...', 'success');
      scheduleSimulatedCaptainRequest();

    } else {
      elements.toggleStatusText.textContent = 'You are OFFLINE';
      elements.toggleStatusText.style.color = 'var(--text-main)';
      elements.onlineDot.classList.remove('online');

      elements.captainOfflineState.classList.remove('hidden');
      elements.captainWaitingState.classList.add('hidden');
      elements.captainIncomingRequest.classList.add('hidden');

      if (state.captain.requestTimer) clearInterval(state.captain.requestTimer);
      showToast('You are now Offline', 'info');
    }
  }

  function scheduleSimulatedCaptainRequest() {
    // Trigger incoming ride request after 4 seconds
    setTimeout(() => {
      if (state.captain.isOnline && !state.captain.currentJob) {
        showIncomingRideRequest();
      }
    }, 4000);
  }

  function showIncomingRideRequest() {
    playSound('alert');
    elements.captainWaitingState.classList.add('hidden');
    elements.captainIncomingRequest.classList.remove('hidden');

    // Generate simulated order
    const fare = Math.floor(65 + Math.random() * 80);
    elements.reqFareVal.textContent = `₹${fare}.00`;
    elements.reqDistVal.textContent = `${(2.5 + Math.random() * 3).toFixed(1)} km`;
    elements.reqPickupLoc.textContent = LOCATIONS_DB[Math.floor(Math.random() * LOCATIONS_DB.length)].name;
    elements.reqDropLoc.textContent = LOCATIONS_DB[Math.floor(Math.random() * LOCATIONS_DB.length)].name;

    state.captain.currentJob = {
      fare: fare,
      otp: '4892'
    };

    // Countdown Timer
    let countdown = 15;
    elements.requestCountdownNum.textContent = countdown;

    if (state.captain.requestTimer) clearInterval(state.captain.requestTimer);

    state.captain.requestTimer = setInterval(() => {
      countdown--;
      elements.requestCountdownNum.textContent = countdown;

      if (countdown <= 0) {
        clearInterval(state.captain.requestTimer);
        // Decline automatically
        elements.captainIncomingRequest.classList.add('hidden');
        elements.captainWaitingState.classList.remove('hidden');
        state.captain.currentJob = null;
        scheduleSimulatedCaptainRequest();
      }
    }, 1000);
  }

  function acceptCaptainJob() {
    if (state.captain.requestTimer) clearInterval(state.captain.requestTimer);
    playSound('success');

    elements.captainIncomingRequest.classList.add('hidden');
    elements.captainActiveJob.classList.remove('hidden');
    elements.captainJobPhase.textContent = 'Navigating to Rider Pickup Location';

    showToast('Ride Accepted! Reach pickup location & enter rider OTP', 'success');
  }

  function verifyCaptainOtp() {
    const inputOtp = elements.captainOtpInput.value.trim();
    if (inputOtp === state.captain.currentJob.otp || inputOtp === '4892' || inputOtp.length === 4) {
      playSound('success');
      elements.captainJobPhase.textContent = 'Trip In-Progress • Drop Passenger Safely';
      elements.jobOtpContainer.classList.add('hidden');
      elements.captainCompleteJobBtn.classList.remove('hidden');
      showToast('OTP Verified! Ride Started.', 'success');
    } else {
      showToast('Invalid OTP! Please ask rider for 4-digit OTP', 'error');
    }
  }

  function completeCaptainJob() {
    const earned = state.captain.currentJob.fare;
    state.captain.dailyEarnings += earned;
    state.captain.tripsCount += 1;

    localStorage.setItem('rapido_captain_earnings', state.captain.dailyEarnings.toString());
    localStorage.setItem('rapido_captain_trips', state.captain.tripsCount.toString());

    elements.captainDailyEarnings.textContent = `₹${state.captain.dailyEarnings.toFixed(2)}`;
    elements.captainTripsCount.textContent = state.captain.tripsCount;

    playSound('success');
    showToast(`Trip Completed! Earned ₹${earned}.00`, 'success');

    // Reset Job
    state.captain.currentJob = null;
    elements.captainActiveJob.classList.add('hidden');
    elements.jobOtpContainer.classList.remove('hidden');
    elements.captainCompleteJobBtn.classList.add('hidden');
    elements.captainOtpInput.value = '';

    elements.captainWaitingState.classList.remove('hidden');
    scheduleSimulatedCaptainRequest();
  }

  // --- 8. WALLET & MODAL HELPERS ---
  function updateWalletUI() {
    elements.navWalletBalance.textContent = `₹${Math.round(state.walletBalance)}`;
    elements.modalWalletBalance.textContent = `₹${state.walletBalance.toFixed(2)}`;
    localStorage.setItem('rapido_wallet', state.walletBalance.toString());
  }

  function openModal(modalEl) {
    modalEl.classList.remove('hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('hidden');
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-circle-exclamation';

    toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${message}</span>`;
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3500);
  }

  function renderRideHistory() {
    elements.tripsHistoryList.innerHTML = '';

    if (state.history.length === 0) {
      elements.tripsHistoryList.innerHTML = `<p class="text-center text-muted" style="padding:20px;">No trip history found.</p>`;
      return;
    }

    state.history.forEach(item => {
      const tripDiv = document.createElement('div');
      tripDiv.className = 'loc-item';
      tripDiv.style.border = '1px solid var(--border-color)';
      tripDiv.style.borderRadius = 'var(--radius-md)';
      tripDiv.style.padding = '12px';
      tripDiv.style.marginBottom = '10px';

      const iconClass = item.service === 'parcel' ? 'fa-box' : 'fa-motorcycle';

      tripDiv.innerHTML = `
        <i class="fa-solid ${iconClass} text-yellow" style="font-size:1.4rem;"></i>
        <div style="flex:1;">
          <strong style="font-size:0.95rem;">${item.pickup.name} → ${item.drop.name}</strong>
          <span style="font-size:0.75rem; color:var(--text-muted); display:block;">${item.date} • ${item.vehicleType.toUpperCase()}</span>
        </div>
        <strong style="font-size:1.1rem; color:var(--color-accent);">₹${item.fare}</strong>
      `;
      elements.tripsHistoryList.appendChild(tripDiv);
    });
  }

  // Render Location Search Results Modal List
  function renderLocationSearchResults(query = '') {
    elements.locationResultsList.innerHTML = '';
    const filtered = LOCATIONS_DB.filter(loc => 
      loc.name.toLowerCase().includes(query.toLowerCase()) || 
      loc.area.toLowerCase().includes(query.toLowerCase())
    );

    filtered.forEach(loc => {
      const item = document.createElement('div');
      item.className = 'loc-item';
      item.innerHTML = `
        <i class="fa-solid ${loc.icon} loc-item-icon"></i>
        <div class="loc-item-text">
          <strong>${loc.name}</strong>
          <p>${loc.area}</p>
        </div>
      `;
      item.addEventListener('click', () => {
        if (activeTargetLocationField === 'pickup') {
          state.pickup = { name: loc.name, lat: loc.lat, lng: loc.lng };
        } else {
          state.drop = { name: loc.name, lat: loc.lat, lng: loc.lng };
        }
        updateMapMarkers();
        updateFareEstimates();
        closeModal(elements.locationModal);
        showToast(`Location set to ${loc.name}`, 'success');
      });
      elements.locationResultsList.appendChild(item);
    });
  }

  // --- 9. EVENT LISTENERS SETUP ---

  // Mode Switcher (Rider vs Captain)
  elements.btnPassengerMode.addEventListener('click', () => {
    elements.btnPassengerMode.classList.add('active');
    elements.btnCaptainMode.classList.remove('active');
    elements.passengerView.classList.add('active');
    elements.captainView.classList.remove('active');
    map.invalidateSize();
  });

  elements.btnCaptainMode.addEventListener('click', () => {
    elements.btnCaptainMode.classList.add('active');
    elements.btnPassengerMode.classList.remove('active');
    elements.captainView.classList.add('active');
    elements.passengerView.classList.remove('active');
  });

  // Service Tabs (Rides vs Parcel)
  elements.serviceTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      elements.serviceTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.activeService = tab.dataset.service;

      if (state.activeService === 'parcel') {
        elements.rideBookingCard.classList.add('hidden');
        elements.parcelBookingCard.classList.remove('hidden');
      } else {
        elements.parcelBookingCard.classList.add('hidden');
        elements.rideBookingCard.classList.remove('hidden');
      }
      updateFareEstimates();
    });
  });

  // Vehicle Selection Cards
  elements.vehicleCards.forEach(card => {
    card.addEventListener('click', () => {
      elements.vehicleCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      state.selectedVehicleType = card.dataset.type;

      // Update button text
      const vehicleTitle = state.selectedVehicleType === 'bike' ? 'Rapido Bike' :
        state.selectedVehicleType === 'auto' ? 'Rapido Auto' : 'Rapido Cab';
      
      elements.btnRequestRide.querySelector('span').textContent = `Book ${vehicleTitle}`;
    });
  });

  // Preset Location Chips
  document.querySelectorAll('.preset-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      state.drop = {
        name: chip.dataset.name,
        lat: parseFloat(chip.dataset.lat),
        lng: parseFloat(chip.dataset.lng)
      };
      updateMapMarkers();
      updateFareEstimates();
      showToast(`Destination set to ${chip.dataset.name}`, 'info');
    });
  });

  // Location Modal Openers
  elements.pickupFieldBox = document.getElementById('pickup-field-box');
  elements.dropFieldBox = document.getElementById('drop-field-box');

  elements.pickupFieldBox.addEventListener('click', () => {
    activeTargetLocationField = 'pickup';
    elements.locationModalTitle.textContent = 'Select Pickup Point';
    renderLocationSearchResults('');
    openModal(elements.locationModal);
  });

  elements.dropFieldBox.addEventListener('click', () => {
    activeTargetLocationField = 'drop';
    elements.locationModalTitle.textContent = 'Select Drop Location';
    renderLocationSearchResults('');
    openModal(elements.locationModal);
  });

  elements.closeLocationModal.addEventListener('click', () => closeModal(elements.locationModal));
  elements.locationModalSearch.addEventListener('input', (e) => renderLocationSearchResults(e.target.value));

  elements.useCurrentLocationBtn.addEventListener('click', () => {
    if (activeTargetLocationField === 'pickup') {
      state.pickup = { name: 'Bengaluru City Center (My Location)', lat: 12.9716, lng: 77.5946 };
    } else {
      state.drop = { name: 'Bengaluru City Center (My Location)', lat: 12.9716, lng: 77.5946 };
    }
    updateMapMarkers();
    updateFareEstimates();
    closeModal(elements.locationModal);
    showToast('Set to Current Location', 'success');
  });

  // Promo Coupon Trigger & Apply
  elements.promoTriggerBox.addEventListener('click', () => openModal(elements.promoModal));
  elements.closePromoModal.addEventListener('click', () => closeModal(elements.promoModal));

  document.querySelectorAll('.use-coupon-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const code = e.target.closest('.coupon-item').dataset.code;
      applyCouponCode(code);
    });
  });

  elements.btnApplyCoupon.addEventListener('click', () => {
    const code = elements.couponCodeInput.value.trim().toUpperCase();
    applyCouponCode(code);
  });

  function applyCouponCode(code) {
    if (code === 'RAPIDO50') {
      state.appliedCoupon = { code: 'RAPIDO50' };
      elements.activePromoText.textContent = 'RAPIDO50 Applied (50% OFF)';
      showToast('Coupon RAPIDO50 Applied Successfully!', 'success');
    } else if (code === 'FREERIDE') {
      state.appliedCoupon = { code: 'FREERIDE' };
      elements.activePromoText.textContent = 'FREERIDE Applied (₹30 OFF)';
      showToast('Coupon FREERIDE Applied!', 'success');
    } else if (code === 'SAVEMORE') {
      state.appliedCoupon = { code: 'SAVEMORE' };
      elements.activePromoText.textContent = 'SAVEMORE Applied (20% OFF)';
      showToast('Coupon SAVEMORE Applied!', 'success');
    } else {
      showToast('Invalid Coupon Code!', 'error');
      return;
    }
    closeModal(elements.promoModal);
    updateFareEstimates();
  }

  // Safety Insurance Checkbox
  elements.safetyInsuranceCheck.addEventListener('change', (e) => {
    state.insuranceApplied = e.target.checked;
    updateFareEstimates();
  });

  // Request Ride & Parcel CTAs
  elements.btnRequestRide.addEventListener('click', startRideBooking);
  elements.btnRequestParcel.addEventListener('click', startRideBooking);
  elements.cancelSearchingBtn.addEventListener('click', cancelCurrentRide);
  elements.cancelActiveRideBtn.addEventListener('click', cancelCurrentRide);

  // Recenter Map
  elements.recenterBtn.addEventListener('click', () => {
    map.flyTo([state.pickup.lat, state.pickup.lng], 15);
  });

  // SOS Emergency Button
  elements.sosBtn.addEventListener('click', () => openModal(elements.sosModal));
  elements.closeSosModal.addEventListener('click', () => closeModal(elements.sosModal));
  elements.call112Btn.addEventListener('click', () => {
    alert('Emergency SOS Signal Sent! Contacting Emergency 112 services...');
    closeModal(elements.sosModal);
  });
  elements.alertContactsBtn.addEventListener('click', () => {
    showToast('Live location shared with emergency contacts!', 'success');
    closeModal(elements.sosModal);
  });

  // Wallet Modal & Quick Add Money
  elements.walletTriggerBtn.addEventListener('click', () => openModal(elements.walletModal));
  elements.closeWalletModal.addEventListener('click', () => closeModal(elements.walletModal));

  document.querySelectorAll('.quick-amounts .amt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const amt = parseFloat(btn.dataset.amt);
      state.walletBalance += amt;
      updateWalletUI();
      playSound('success');
      showToast(`Added ₹${amt} to Rapido Wallet`, 'success');
    });
  });

  elements.btnAddMoney.addEventListener('click', () => {
    state.walletBalance += 250;
    updateWalletUI();
    playSound('success');
    showToast('Added ₹250 to Rapido Wallet via UPI', 'success');
  });

  // History Modal
  elements.historyTriggerBtn.addEventListener('click', () => {
    renderRideHistory();
    openModal(elements.historyModal);
  });
  elements.closeHistoryModal.addEventListener('click', () => closeModal(elements.historyModal));

  // Rating Modal
  elements.closeRatingModal.addEventListener('click', () => closeModal(elements.ratingModal));
  elements.btnSubmitFeedback.addEventListener('click', () => {
    closeModal(elements.ratingModal);
    showToast('Thank you for rating your Rapido Captain!', 'success');
  });

  // Star Rating Interaction
  document.querySelectorAll('#star-rating-row .star').forEach(star => {
    star.addEventListener('click', (e) => {
      const rating = parseInt(e.target.dataset.star);
      document.querySelectorAll('#star-rating-row .star').forEach((s, idx) => {
        if (idx < rating) s.classList.add('active');
        else s.classList.remove('active');
      });
    });
  });

  // Captain Mode Events
  elements.captainOnlineCheckbox.addEventListener('change', (e) => toggleCaptainOnline(e.target.checked));
  elements.captainAcceptBtn.addEventListener('click', acceptCaptainJob);
  elements.captainRejectBtn.addEventListener('click', () => {
    if (state.captain.requestTimer) clearInterval(state.captain.requestTimer);
    elements.captainIncomingRequest.classList.add('hidden');
    elements.captainWaitingState.classList.remove('hidden');
    state.captain.currentJob = null;
    scheduleSimulatedCaptainRequest();
  });
  elements.verifyOtpBtn.addEventListener('click', verifyCaptainOtp);
  elements.captainCompleteJobBtn.addEventListener('click', completeCaptainJob);

  // Theme Toggle (Dark / Light)
  elements.themeToggleBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('rapido_theme', state.theme);

    if (state.theme === 'light') {
      elements.themeIcon.className = 'fa-solid fa-sun';
    } else {
      elements.themeIcon.className = 'fa-solid fa-moon';
    }

    // Update Map tile layer style
    if (map) {
      map.eachLayer(layer => {
        if (layer instanceof L.TileLayer) {
          map.removeLayer(layer);
        }
      });
      const newUrl = state.theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
      L.tileLayer(newUrl, { maxZoom: 19, subdomains: 'abcd' }).addTo(map);
    }
  });

  // Sound Toggle
  elements.soundToggleBtn.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    localStorage.setItem('rapido_sound', JSON.stringify(state.soundEnabled));

    if (state.soundEnabled) {
      elements.soundToggleBtn.classList.add('active');
      showToast('Sound Effects Enabled', 'info');
    } else {
      elements.soundToggleBtn.classList.remove('active');
      showToast('Sound Effects Muted', 'info');
    }
  });

  // Initial Initialization
  updateWalletUI();
  initMap();
  updateFareEstimates();

  console.log('Rapido Clone App initialized successfully!');
});