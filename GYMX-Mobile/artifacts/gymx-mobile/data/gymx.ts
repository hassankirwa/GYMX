
export type GymxIcon = 'home' | 'calendar' | 'shopping-bag' | 'tag' | 'credit-card' | 'book-open' | 'layers' | 'map-pin' | 'clock' | 'user' | 'heart' | 'star' | 'chevron-right' | 'arrow-left' | 'arrow-right' | 'check' | 'plus' | 'minus' | 'search' | 'sliders' | 'bell' | 'settings' | 'help-circle' | 'unlock' | 'gift' | 'activity' | 'users' | 'camera' | 'plus-circle' | 'check-circle' | 'x';
export type MarketplaceOffer = { id: string; kind: string; title: string; detail: string; hostName: string; role: string; clubName: string; clubId: string; time: string; price: string; spots: number; color: 'plum' | 'ochre' | 'sage'; classId: string; goals: string[] };
export type MembershipTier = 'guest' | 'standard' | 'vip';
export type ClassType = 'included' | 'addon';
export type MembershipPlan = { id: string; name: string; tier: Exclude<MembershipTier, 'guest'>; crossClubAccess: boolean; price: string; period: string; description: string; perks: string[]; access: string };
export type Club = { id: string; name: string; location: string; distance: string; imageKey: 'hero' | 'group'; rating: string; accent: string; category: string; description: string; amenities: string[]; status: 'Open' | 'Busy'; statusDetail: string; capacity: number; memberships: MembershipPlan[] };
export type GymxClass = { id: string; title: string; category: string; level: string; date: string; dateShort: string; time: string; duration: string; coach: string; room: string; price: string; addonPrice?: string; guestPrice?: string; classType: ClassType; spots: number; color: 'lime' | 'blue' | 'gold'; imageKey: 'hero' | 'group'; clubId: string };
export type Service = { id: string; label: string; icon: GymxIcon; description: string; route: string };
export type Trainer = { id: string; name: string; specialty: string; club: string; clubId: string; nextSession: string; imageKey: 'hero' | 'group'; bio: string };
export const CLUBS: Club[] = [
  { id: 'westlands', name: 'GYMX Westlands', location: 'Muthangari Drive, Nairobi', distance: '1.8 km away', imageKey: 'hero', rating: '4.9', accent: 'Central studio', category: 'Strength & conditioning', description: 'A focused training club for strength, conditioning, and coached sessions in the heart of Westlands.', amenities: ['Strength floor', 'Recovery lounge', 'Cycle studio', 'Cafe'], status: 'Open', statusDetail: 'Moderate floor · 45% capacity', capacity: 45, memberships: [
    { id: 'westlands-flex', name: 'Flex access', tier: 'standard', crossClubAccess: false, price: 'KES 9,500', period: 'month', description: 'Train at Westlands with flexible access.', perks: ['8 club visits per month', 'Class booking included', 'Cancel anytime'], access: 'Westlands club access' },
    { id: 'westlands-unlimited', name: 'Unlimited', tier: 'vip', crossClubAccess: true, price: 'KES 12,000', period: 'month', description: 'Unlimited training for your everyday rhythm.', perks: ['Unlimited club visits', 'Priority class booking', 'Recovery lounge access'], access: 'Westlands + all GYMX clubs' },
  ] },
  { id: 'kilimani', name: 'GYMX Kilimani', location: 'Argwings Kodhek Rd, Nairobi', distance: '4.2 km away', imageKey: 'group', rating: '4.8', accent: 'Signature club', category: 'Mind & body', description: 'A bright, social club built around mobility, yoga, recovery, and sustainable training habits.', amenities: ['Functional zone', 'Yoga studio', 'Sauna', 'Smoothie bar'], status: 'Busy', statusDetail: 'Busy floor · 85% capacity', capacity: 85, memberships: [
    { id: 'kilimani-flex', name: 'Studio access', tier: 'standard', crossClubAccess: false, price: 'KES 9,500', period: 'month', description: 'A simple way to build a consistent studio habit.', perks: ['8 club visits per month', 'Yoga and Pilates classes', 'Sauna access'], access: 'Kilimani club access' },
    { id: 'kilimani-unlimited', name: 'Unlimited', tier: 'vip', crossClubAccess: false, price: 'KES 12,000', period: 'month', description: 'Full access to every Kilimani experience.', perks: ['Unlimited club visits', 'Priority class booking', 'Bring a friend once a month'], access: 'Kilimani club access' },
  ] },
  { id: 'harlequins', name: 'Alpha Fit Harlequins', location: 'Kenya Harlequins RFC, Ngong Road, Nairobi', distance: '6.1 km away', imageKey: 'hero', rating: '4.9', accent: 'Functional HQ', category: 'Functional fitness', description: 'Community-driven functional training at Kenya Harlequins RFC, with constantly varied programming and an on-site bar.', amenities: ['600m² open gym', 'Kids area', 'On-site bar', 'Physio desk'], status: 'Open', statusDetail: 'Moderate floor · 44% occupancy', capacity: 220, memberships: [
    { id: 'harlequins-standard', name: 'Standard', tier: 'standard', crossClubAccess: false, price: 'KES 9,500', period: 'month', description: 'Core classes and open gym at Harlequins.', perks: ['Included group classes', 'Open gym access', 'Member rates on add-ons'], access: 'Harlequins club access' },
    { id: 'harlequins-unlimited', name: 'Unlimited', tier: 'vip', crossClubAccess: true, price: 'KES 12,000', period: 'month', description: 'Unlimited training plus specialty class access.', perks: ['Unlimited class bookings', 'Specialty sessions included', 'Guest pass once a month'], access: 'Harlequins + GYMX clubs' },
  ] },
];
export const CLASSES: GymxClass[] = [
  { id: 'strength-1', title: 'Strength Training', category: 'Strength', level: 'Intermediate', date: 'Thursday, 26 February', dateShort: 'Thu 26', time: '07:00', duration: '1 hour', coach: 'Rahul Verma', room: 'Studio Room 2', price: 'KES 1,500', guestPrice: 'KES 1,500', classType: 'included', spots: 6, color: 'lime', imageKey: 'hero', clubId: 'westlands' },
  { id: 'yoga-1', title: 'Flow Yoga', category: 'Mind & Body', level: 'All levels', date: 'Thursday, 26 February', dateShort: 'Thu 26', time: '08:30', duration: '1.5 hours', coach: 'Emily Tran', room: 'Studio Room 1', price: 'KES 1,500', guestPrice: 'KES 1,500', classType: 'included', spots: 12, color: 'blue', imageKey: 'group', clubId: 'kilimani' },
  { id: 'hiit-1', title: 'HIIT Express', category: 'Conditioning', level: 'Advanced', date: 'Friday, 27 February', dateShort: 'Fri 27', time: '18:00', duration: '45 minutes', coach: 'Jordan Kim', room: 'Performance Zone', price: 'KES 1,200', guestPrice: 'KES 1,200', classType: 'included', spots: 3, color: 'gold', imageKey: 'hero', clubId: 'westlands' },
  { id: 'reformer-1', title: 'Reformer Pilates', category: 'Mind & Body', level: 'All levels', date: 'Saturday, 28 February', dateShort: 'Sat 28', time: '09:00', duration: '1 hour', coach: 'Nina Shah', room: 'Pilates Studio', price: 'KES 2,500', addonPrice: 'KES 2,500', guestPrice: 'KES 2,500', classType: 'addon', spots: 0, color: 'blue', imageKey: 'group', clubId: 'kilimani' },
  { id: 'clinic-1', title: 'Gymnastics Clinic', category: 'Specialty', level: 'All levels', date: 'Saturday, 28 February', dateShort: 'Sat 28', time: '10:00', duration: '2 hours', coach: 'Nina Shah', room: 'Performance Zone', price: 'KES 2,500', addonPrice: 'KES 2,500', guestPrice: 'KES 2,500', classType: 'addon', spots: 4, color: 'gold', imageKey: 'group', clubId: 'kilimani' },
];
export const MARKETPLACE_OFFERS: MarketplaceOffer[] = [
  { id: 'offer-strength', kind: 'PERSONAL', title: 'A stronger week, built around you.', detail: 'A coached hour with a clear plan and a little more confidence.', hostName: 'Rahul Verma', role: 'Strength · conditioning', clubName: 'GYMX Westlands', clubId: 'westlands', time: 'Thu 07:00', price: 'KES 1,500', spots: 6, color: 'plum', classId: 'strength-1', goals: ['Get stronger', 'Just browse'] },
  { id: 'offer-hiit', kind: 'SMALL GROUP', title: 'Train with people who show up.', detail: 'Low-key, high-focus conditioning. Three spots, one good hour.', hostName: 'GYMX Westlands', role: 'HIIT · performance', clubName: 'GYMX Westlands', clubId: 'westlands', time: 'Fri 18:00', price: 'KES 1,200', spots: 3, color: 'ochre', classId: 'hiit-1', goals: ['Get stronger', 'Meet my people', 'Just browse'] },
  { id: 'offer-flow', kind: 'MOVE WELL', title: 'Move well, wherever you are.', detail: 'A calm, accessible session for the days that need less noise.', hostName: 'Emily Tran', role: 'Yoga · mobility', clubName: 'GYMX Kilimani', clubId: 'kilimani', time: 'Thu 08:30', price: 'KES 1,500', spots: 12, color: 'sage', classId: 'yoga-1', goals: ['Move better', 'Meet my people', 'Just browse'] },
];
export const TRAINERS: Trainer[] = [
  { id: 'rahul', name: 'Rahul Verma', specialty: 'Strength & conditioning', club: 'GYMX Westlands', clubId: 'westlands', nextSession: 'Strength Training · Thu 07:00', imageKey: 'hero', bio: 'Rahul coaches practical strength habits that make every session feel more capable.' },
  { id: 'emily', name: 'Emily Tran', specialty: 'Yoga & mobility', club: 'GYMX Kilimani', clubId: 'kilimani', nextSession: 'Flow Yoga · Thu 08:30', imageKey: 'group', bio: 'Emily helps members build calm, mobile movement through accessible yoga and breath-led coaching.' },
  { id: 'jordan', name: 'Jordan Kim', specialty: 'HIIT & performance', club: 'GYMX Westlands', clubId: 'westlands', nextSession: 'HIIT Express · Fri 18:00', imageKey: 'hero', bio: 'Jordan brings energy and structure to performance sessions for members who like to move with intent.' },
  { id: 'nina', name: 'Nina Shah', specialty: 'Pilates & control', club: 'GYMX Kilimani', clubId: 'kilimani', nextSession: 'Reformer Pilates · Sat 09:00', imageKey: 'group', bio: 'Nina’s sessions combine control, stability, and thoughtful progress for every level.' },
];
export const SERVICES: Service[] = [
  { id: 'access', label: 'Club access', icon: 'unlock', description: 'Open your member entry pass', route: '/access' },
  { id: 'timetable', label: 'Timetable', icon: 'calendar', description: 'Find your next session', route: '/schedule' },
  { id: 'rewards', label: 'Rewards', icon: 'gift', description: 'Points from visits and bookings', route: '/rewards' },
  { id: 'progress', label: 'My progress', icon: 'activity', description: 'Track your fitness journey', route: '/progress' },
  { id: 'store', label: 'Store', icon: 'shopping-bag', description: 'Gear and wellness', route: '/store' },
  { id: 'passes', label: 'Passes', icon: 'tag', description: 'Manage your credits', route: '/passes' },
  { id: 'membership', label: 'Membership', icon: 'credit-card', description: 'Plan and payments', route: '/membership' },
  { id: 'classes', label: 'Classes', icon: 'book-open', description: 'Train your way', route: '/schedule' },
  { id: 'trainers', label: 'Trainers', icon: 'users', description: 'Meet your coaches', route: '/trainers' },
  { id: 'blocks', label: 'Training blocks', icon: 'layers', description: 'Build your routine', route: '/programs' },
  { id: 'join', label: 'Join GYMX', icon: 'plus-circle', description: 'Create your member profile', route: '/join' },
];
export const PRODUCTS = [
  { id: 'bottle', name: 'GYMX Steel Bottle', detail: '750 ml · Matte finish', price: 'KES 2,400' },
  { id: 'band', name: 'Resistance Band Set', detail: '3 levels · Travel pouch', price: 'KES 1,800' },
  { id: 'towel', name: 'Performance Towel', detail: 'Quick dry · GYMX mark', price: 'KES 1,600' },
];
export function getClass(id: string) { return CLASSES.find((item) => item.id === id) ?? CLASSES[0]; }
export function getClub(id: string) { return CLUBS.find((item) => item.id === id) ?? CLUBS[0]; }
export function getTrainer(id: string) { return TRAINERS.find((item) => item.id === id) ?? TRAINERS[0]; }
export function getClassesForClub(clubId: string) { return CLASSES.filter((item) => item.clubId === clubId); }
export function getMembershipPlan(clubId: string, planId: string) { return getClub(clubId).memberships.find((plan) => plan.id === planId); }
export function getMembershipTier(clubId: string, planId: string, fallback: Exclude<MembershipTier, 'guest'> = 'standard') { return getMembershipPlan(clubId, planId)?.tier ?? fallback; }
export type ClassAccess = { label: 'Included' | 'Add-On' | 'Drop-In'; detail: string; price: string; isIncluded: boolean };
export function getClassAccess(item: GymxClass, tier: MembershipTier): ClassAccess {
  if (item.classType === 'included' && tier !== 'guest') return { label: 'Included', detail: 'Included with your membership', price: 'KES 0', isIncluded: true };
  if (item.classType === 'addon' && tier === 'vip') return { label: 'Included', detail: 'Included with VIP membership', price: 'KES 0', isIncluded: true };
  if (item.classType === 'addon' && tier === 'standard') return { label: 'Add-On', detail: 'Member discounted rate', price: item.addonPrice ?? item.price, isIncluded: false };
  return { label: 'Drop-In', detail: 'Full single-session rate', price: item.guestPrice ?? item.price, isIncluded: false };
}
export function imageForKey(key: 'hero' | 'group') { return key === 'hero' ? require('@/assets/images/hero-training.jpg') : require('@/assets/images/group-class.jpg'); }
