import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { Plus, Save, Trash2, FileText, Send, Calendar, Briefcase, Umbrella, Sun, Printer } from 'lucide-react';

const ACTIVITY_CODES = [
  { code: '01', description: 'Arbeid Intern < 630A', section: 'Gewerkte uren montage' },
  { code: '02', description: 'Arbeid int. > 630A < 1000A', section: 'Gewerkte uren montage' },
  { code: '04', description: 'Arbeid int. > 1000A', section: 'Gewerkte uren montage' },
  { code: '05', description: 'Leerling Stagiair', section: 'Gewerkte uren montage' },
  { code: '06', description: 'Arbeid ZZP / inleners', section: 'Gewerkte uren montage' },
  { code: '07', description: 'Arbeid Extern laag', section: 'Montage buiten' },
  { code: '08', description: 'Arbeid Extern Hoog', section: 'Montage buiten' },
  { code: '09', description: 'Intern Transport', section: 'Gewerkte uren montage' },
  { code: '10', description: 'Uurtarief intercompany', section: 'Gewerkte uren montage' },
  { code: '11', description: 'Algemene werkzaamheden', section: 'Gewerkte uren montage' },
  { code: '12', description: 'Opruim werkzaamheden', section: 'Gewerkte uren montage' },
  { code: '13', description: 'Kantoor', section: 'Administratie' },
  { code: '14', description: 'Intern transport Projecten', section: 'Administratie' },
  { code: '15', description: 'Arbeid Werk Leren BBL', section: 'Gewerkte uren montage' },
  { code: '21', description: 'Verlof (onbetaald)', section: 'Verlof' },
  { code: '22', description: 'Verlof (betaald)', section: 'Verlof' },
  { code: '25', description: 'Nationale Feestdagen', section: 'Verlof' },
  { code: '30', description: 'Dokter/tandarts/ziekenhuis', section: 'Verlof' },
  { code: '35', description: 'Ziek', section: 'Verlof' },
  { code: '50', description: 'Arbeid extern laag / ZZP inlener', section: 'Gewerkte uren montage' },
  { code: '60', description: 'Test werkzaamheden', section: 'Gewerkte uren montage' },
  { code: '70', description: 'Tekenwerkzaamheden', section: 'Gewerkte uren montage' },
];

// Activities booked on a project (Syntess kostensoort 5510); all others (verlof, ziek, kantoor, ...) may not carry a project number.
const PROJECT_ACTIVITY_CODES = new Set(['01', '02', '04', '05', '06', '07', '08', '10', '15', '50', '60', '70']);

const DAY_FIELDS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

const isProjectActivity = (code: string) => PROJECT_ACTIVITY_CODES.has(code);

const isMissingProjectNumber = (entry: { activity_code: string; project_number?: string | null } & Record<string, any>) =>
  isProjectActivity(entry.activity_code) &&
  !(entry.project_number || '').trim() &&
  DAY_FIELDS.some(day => parseFloat(String(entry[day] ?? '')) > 0);

const LEAVE_TYPES = [
  { code: 'sick', label: 'Ziek', description: 'Ziekmelding' },
  { code: 'doctor', label: 'Tandarts/Huisarts/Fysio', description: 'Medische afspraak' },
  { code: 'specialist', label: 'Specialist/Ziekenhuis', description: 'Ziekenhuisbezoek' },
  { code: 'special_leave', label: 'Bijzonder verlof', description: 'Bijzonder verlof' },
  { code: 'public_holiday', label: 'Feestdag', description: 'Feestdag' },
  { code: 'adv', label: 'ADV', description: 'ADV dag' },
  { code: 'time_for_time', label: 'Tijd voor tijd', description: 'Compensatieverlof' },
];

type TabType = 'weekstaat' | 'verlof' | 'vakantie';

interface WeekstaatEntry {
  id?: string;
  activity_code: string;
  activity_description: string;
  project_number: string;
  workorder_number: string;
  monday: number;
  tuesday: number;
  wednesday: number;
  thursday: number;
  friday: number;
  saturday: number;
  sunday: number;
}

export default function UrenstaatVerlof() {
  const [activeTab, setActiveTab] = useState<TabType>('weekstaat');
  const [user, setUser] = useState<any>(null);

  // Weekstaat state
  const [weekstaten, setWeekstaten] = useState<any[]>([]);
  const [selectedWeekstaat, setSelectedWeekstaat] = useState<any>(null);
  const [entries, setEntries] = useState<WeekstaatEntry[]>([]);

  // Verlof state
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leave_type: 'sick',
    start_date: '',
    end_date: '',
    is_partial_day: false,
    start_time: '',
    end_time: '',
    description: ''
  });

  // Vakantie state
  const [vacationRequests, setVacationRequests] = useState<any[]>([]);
  const [vacationBalance, setVacationBalance] = useState<any>(null);
  const [showVacationForm, setShowVacationForm] = useState(false);
  const [vacationForm, setVacationForm] = useState({
    start_date: '',
    end_date: '',
    description: ''
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      if (activeTab === 'weekstaat') {
        loadWeekstaten();
      } else if (activeTab === 'verlof') {
        loadLeaveRequests();
      } else if (activeTab === 'vakantie') {
        loadVacationRequests();
        loadVacationBalance();
      }
    }
  }, [activeTab, user]);

  const loadUser = async () => {
    const currentUserId = localStorage.getItem('currentUserId');
    if (!currentUserId) return;

    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', currentUserId)
      .maybeSingle();

    setUser(userData);
  };

  // ============ WEEKSTAAT FUNCTIONS ============

  const getISOWeekAndYear = (date: Date): { week: number; year: number } => {
    const target = new Date(date.valueOf());
    const dayNumber = (date.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNumber + 3);
    const firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) {
      target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
    }
    const week = 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);

    // Determine the year for the week (ISO week year)
    const targetYear = target.getFullYear();
    return { week, year: targetYear };
  };

  const getWeekDates = (weekNumber: number, year: number): Date[] => {
    const jan4 = new Date(year, 0, 4);
    const dayOfWeek = (jan4.getDay() + 6) % 7;
    const monday = new Date(jan4);
    monday.setDate(jan4.getDate() - dayOfWeek + (weekNumber - 1) * 7);
    const dates: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      dates.push(d);
    }
    return dates;
  };

  const generateWeeksList = () => {
    const weeks = [];
    const today = new Date();

    // Generate past 16 weeks plus current week and next 4 weeks
    for (let i = -16; i <= 4; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + (i * 7));
      const { week, year } = getISOWeekAndYear(date);

      // Check if we already have this week in our list (avoid duplicates)
      if (!weeks.find(w => w.week_number === week && w.year === year)) {
        weeks.push({
          id: `generated-${year}-${week}`,
          week_number: week,
          year: year,
          status: 'draft',
          created_at: new Date().toISOString(),
          user_id: user?.id,
          isGenerated: true
        });
      }
    }

    // Sort by year descending, then week descending
    weeks.sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.week_number - a.week_number;
    });

    return weeks;
  };

  const loadWeekstaten = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('weekstaten')
      .select('*')
      .eq('user_id', user.id)
      .order('year', { ascending: false })
      .order('week_number', { ascending: false });

    if (error) {
      toast.error('Fout bij het laden van weekstaten');
      return;
    }

    // Generate a list of all weeks (past 8 weeks + current + next 8 weeks)
    const generatedWeeks = generateWeeksList();

    // Merge with existing weekstaten from database
    const existingWeekstaten = data || [];
    const mergedWeekstaten = generatedWeeks.map(generatedWeek => {
      const existing = existingWeekstaten.find(
        w => w.week_number === generatedWeek.week_number && w.year === generatedWeek.year
      );
      return existing || generatedWeek;
    });

    setWeekstaten(mergedWeekstaten);
  };

  const loadWeekstaatDetails = async (weekstaat: any) => {
    // If it's a generated week (doesn't exist in DB yet), create it first
    if (weekstaat.isGenerated) {
      const { data, error } = await supabase
        .from('weekstaten')
        .insert([{
          user_id: user.id,
          week_number: weekstaat.week_number,
          year: weekstaat.year,
          status: 'draft'
        }])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          // Already exists, fetch it
          const { data: existing } = await supabase
            .from('weekstaten')
            .select('*')
            .eq('user_id', user.id)
            .eq('week_number', weekstaat.week_number)
            .eq('year', weekstaat.year)
            .maybeSingle();

          if (existing) {
            setSelectedWeekstaat(existing);
            const { data: entriesData } = await supabase
              .from('weekstaat_entries')
              .select('*')
              .eq('weekstaat_id', existing.id);
            // Convert 0 values to empty strings for editing
            const processedEntries = (entriesData || []).map((entry: any) => ({
              ...entry,
              monday: entry.monday === 0 ? '' : entry.monday,
              tuesday: entry.tuesday === 0 ? '' : entry.tuesday,
              wednesday: entry.wednesday === 0 ? '' : entry.wednesday,
              thursday: entry.thursday === 0 ? '' : entry.thursday,
              friday: entry.friday === 0 ? '' : entry.friday,
              saturday: entry.saturday === 0 ? '' : entry.saturday,
              sunday: entry.sunday === 0 ? '' : entry.sunday
            }));
            setEntries(processedEntries);
            await loadWeekstaten(); // Refresh the list
          }
        } else {
          toast.error('Fout bij aanmaken weekstaat');
        }
        return;
      }

      setSelectedWeekstaat(data);
      setEntries([]);
      await loadWeekstaten(); // Refresh the list
      return;
    }

    // Load existing weekstaat
    const { data: weekstaatData } = await supabase
      .from('weekstaten')
      .select('*')
      .eq('id', weekstaat.id)
      .maybeSingle();

    setSelectedWeekstaat(weekstaatData);

    const { data: entriesData } = await supabase
      .from('weekstaat_entries')
      .select('*')
      .eq('weekstaat_id', weekstaat.id);

    // Convert 0 values to empty strings for editing
    const processedEntries = (entriesData || []).map((entry: any) => ({
      ...entry,
      monday: entry.monday === 0 ? '' : entry.monday,
      tuesday: entry.tuesday === 0 ? '' : entry.tuesday,
      wednesday: entry.wednesday === 0 ? '' : entry.wednesday,
      thursday: entry.thursday === 0 ? '' : entry.thursday,
      friday: entry.friday === 0 ? '' : entry.friday,
      saturday: entry.saturday === 0 ? '' : entry.saturday,
      sunday: entry.sunday === 0 ? '' : entry.sunday
    }));

    setEntries(processedEntries);
  };

  const createNewWeekstaat = async () => {
    console.log('Creating new weekstaat...', { user });
    if (!user) {
      toast.error('Gebruiker niet geladen');
      return;
    }
    const currentDate = new Date();
    let weekNumber = getISOWeek(currentDate);
    let year = currentDate.getFullYear();

    // Check if current week already exists, if so try next week
    const { data: existingCurrent } = await supabase
      .from('weekstaten')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('week_number', weekNumber)
      .eq('year', year)
      .maybeSingle();

    if (existingCurrent) {
      if (existingCurrent.status === 'draft' || existingCurrent.status === 'rejected') {
        await loadWeekstaatDetails(existingCurrent);
        return;
      }
      // Current week is submitted/approved, try next week
      const nextWeekDate = new Date(currentDate);
      nextWeekDate.setDate(nextWeekDate.getDate() + 7);
      const nextWeekInfo = getISOWeekAndYear(nextWeekDate);
      weekNumber = nextWeekInfo.week;
      year = nextWeekInfo.year;
    }

    const { data, error } = await supabase
      .from('weekstaten')
      .insert([{
        user_id: user.id,
        week_number: weekNumber,
        year: year,
        status: 'draft'
      }])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        const { data: existing } = await supabase
          .from('weekstaten')
          .select('*')
          .eq('user_id', user.id)
          .eq('week_number', weekNumber)
          .eq('year', year)
          .maybeSingle();

        if (existing) {
          await loadWeekstaatDetails(existing);
        }
      } else {
        toast.error('Fout bij aanmaken weekstaat');
      }
      return;
    }

    toast.success('Weekstaat aangemaakt');
    await loadWeekstaten();
    await loadWeekstaatDetails(data);
  };

  const saveWeekstaat = async (): Promise<boolean> => {
    if (!selectedWeekstaat) return false;

    if (entries.some(isMissingProjectNumber)) {
      toast('Let op: vul bij elke projectactiviteit een projectnummer in voordat je indient', { icon: '⚠️' });
    }

    setLoading(true);
    try {
      // Delete existing entries
      await supabase
        .from('weekstaat_entries')
        .delete()
        .eq('weekstaat_id', selectedWeekstaat.id);

      // Insert new entries
      if (entries.length > 0) {
        const { error } = await supabase
          .from('weekstaat_entries')
          .insert(entries.map(entry => ({
            weekstaat_id: selectedWeekstaat.id,
            activity_code: entry.activity_code,
            activity_description: entry.activity_description,
            project_number: isProjectActivity(entry.activity_code) ? (entry.project_number || '').trim() || null : null,
            workorder_number: entry.workorder_number,
            monday: entry.monday === '' ? 0 : (parseFloat(entry.monday.toString()) || 0),
            tuesday: entry.tuesday === '' ? 0 : (parseFloat(entry.tuesday.toString()) || 0),
            wednesday: entry.wednesday === '' ? 0 : (parseFloat(entry.wednesday.toString()) || 0),
            thursday: entry.thursday === '' ? 0 : (parseFloat(entry.thursday.toString()) || 0),
            friday: entry.friday === '' ? 0 : (parseFloat(entry.friday.toString()) || 0),
            saturday: entry.saturday === '' ? 0 : (parseFloat(entry.saturday.toString()) || 0),
            sunday: entry.sunday === '' ? 0 : (parseFloat(entry.sunday.toString()) || 0)
          })));

        if (error) throw error;
      }

      toast.success('Weekstaat opgeslagen');
      return true;
    } catch (error) {
      console.error('Error saving weekstaat:', error);
      toast.error('Fout bij opslaan weekstaat');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const submitWeekstaat = async () => {
    if (!selectedWeekstaat) return;

    const missing = entries.filter(isMissingProjectNumber);
    if (missing.length > 0) {
      toast.error(
        `Projectnummer verplicht bij projectactiviteiten. Vul het projectnummer in bij: ${missing.map(e => `${e.activity_code} - ${e.activity_description}`).join(', ')}`,
        { duration: 6000 }
      );
      return;
    }

    if (!(await saveWeekstaat())) return;

    const { error } = await supabase
      .from('weekstaten')
      .update({
        status: 'submitted',
        submitted_at: new Date().toISOString()
      })
      .eq('id', selectedWeekstaat.id);

    if (error) {
      toast.error('Fout bij indienen weekstaat');
      return;
    }

    toast.success('Weekstaat ingediend voor goedkeuring');
    setSelectedWeekstaat(null);
    loadWeekstaten();
  };

  const addEntry = () => {
    setEntries([...entries, {
      activity_code: '01',
      activity_description: 'Arbeid Intern < 630A',
      project_number: '',
      workorder_number: '',
      monday: '' as any,
      tuesday: '' as any,
      wednesday: '' as any,
      thursday: '' as any,
      friday: '' as any,
      saturday: '' as any,
      sunday: '' as any
    }]);
  };

  const updateEntry = (index: number, field: string, value: any) => {
    const newEntries = [...entries];
    newEntries[index] = { ...newEntries[index], [field]: value };
    setEntries(newEntries);
  };

  const deleteEntry = (index: number) => {
    setEntries(entries.filter((_, i) => i !== index));
  };

  // ============ VERLOF FUNCTIONS ============

  const loadLeaveRequests = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Fout bij laden verlofaanvragen');
      return;
    }

    setLeaveRequests(data || []);
  };

  const submitLeaveRequest = async () => {
    console.log('Submitting leave request...', { user, leaveForm });
    if (!user) {
      toast.error('Gebruiker niet geladen');
      return;
    }
    if (!leaveForm.start_date) {
      toast.error('Vul een startdatum in');
      return;
    }

    if (leaveForm.is_partial_day) {
      if (!leaveForm.start_time || !leaveForm.end_time) {
        toast.error('Vul start- en eindtijd in voor gedeeltelijke afwezigheid');
        return;
      }
      if (!leaveForm.end_date) {
        leaveForm.end_date = leaveForm.start_date;
      }
    } else {
      if (!leaveForm.end_date) {
        toast.error('Vul een einddatum in');
        return;
      }
    }

    let daysCount = 0;
    let hoursCount = null;

    if (leaveForm.is_partial_day) {
      const startTime = leaveForm.start_time.split(':');
      const endTime = leaveForm.end_time.split(':');
      const startMinutes = parseInt(startTime[0]) * 60 + parseInt(startTime[1]);
      const endMinutes = parseInt(endTime[0]) * 60 + parseInt(endTime[1]);
      hoursCount = (endMinutes - startMinutes) / 60;

      if (hoursCount <= 0) {
        toast.error('Eindtijd moet na de starttijd zijn');
        return;
      }
    } else {
      daysCount = calculateDays(leaveForm.start_date, leaveForm.end_date);
    }

    const { error } = await supabase
      .from('leave_requests')
      .insert([{
        user_id: user.id,
        leave_type: leaveForm.leave_type,
        start_date: leaveForm.start_date,
        end_date: leaveForm.end_date,
        is_partial_day: leaveForm.is_partial_day,
        start_time: leaveForm.is_partial_day ? leaveForm.start_time : null,
        end_time: leaveForm.is_partial_day ? leaveForm.end_time : null,
        days_count: daysCount,
        hours_count: hoursCount,
        description: leaveForm.description,
        status: 'pending',
        submitted_at: new Date().toISOString()
      }]);

    if (error) {
      console.error('Error submitting leave request:', error);
      toast.error('Fout bij indienen verlofaanvraag');
      return;
    }

    toast.success('Verlofaanvraag ingediend');
    setShowLeaveForm(false);
    setLeaveForm({ leave_type: 'sick', start_date: '', end_date: '', is_partial_day: false, start_time: '', end_time: '', description: '' });
    loadLeaveRequests();
  };

  const deleteLeaveRequest = async (id: string) => {
    const { error } = await supabase
      .from('leave_requests')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Fout bij verwijderen');
      return;
    }

    toast.success('Verlofaanvraag verwijderd');
    loadLeaveRequests();
  };

  // ============ VAKANTIE FUNCTIONS ============

  const loadVacationRequests = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('vacation_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false});

    if (error) {
      toast.error('Fout bij laden vakantieaanvragen');
      return;
    }

    setVacationRequests(data || []);
  };

  const loadVacationBalance = async () => {
    if (!user) return;

    const currentYear = new Date().getFullYear();

    let { data, error } = await supabase
      .from('user_vacation_balance')
      .select('*')
      .eq('user_id', user.id)
      .eq('year', currentYear)
      .maybeSingle();

    if (error) {
      console.error('Error loading vacation balance:', error);
      return;
    }

    if (!data) {
      const { data: newBalance, error: createError } = await supabase
        .from('user_vacation_balance')
        .insert([{
          user_id: user.id,
          year: currentYear,
          total_days: 25.0,
          used_days: 0,
          pending_days: 0
        }])
        .select()
        .single();

      if (createError) {
        console.error('Error creating vacation balance:', createError);
        return;
      }

      data = newBalance;
    }

    setVacationBalance(data);
  };

  const submitVacationRequest = async () => {
    console.log('Submitting vacation request...', { user, vacationForm });
    if (!user) {
      toast.error('Gebruiker niet geladen');
      return;
    }
    if (!vacationForm.start_date || !vacationForm.end_date) {
      toast.error('Vul alle verplichte velden in');
      return;
    }

    const daysCount = calculateDays(vacationForm.start_date, vacationForm.end_date);

    // Check if enough days available
    if (vacationBalance && (vacationBalance.available_days < daysCount)) {
      toast.error(`Onvoldoende vakantiedagen beschikbaar (${vacationBalance.available_days} beschikbaar)`);
      return;
    }

    const { error } = await supabase
      .from('vacation_requests')
      .insert([{
        user_id: user.id,
        start_date: vacationForm.start_date,
        end_date: vacationForm.end_date,
        days_count: daysCount,
        description: vacationForm.description,
        status: 'pending',
        submitted_at: new Date().toISOString()
      }]);

    if (error) {
      toast.error('Fout bij indienen vakantieaanvraag');
      return;
    }

    toast.success('Vakantieaanvraag ingediend');
    setShowVacationForm(false);
    setVacationForm({ start_date: '', end_date: '', description: '' });
    loadVacationRequests();
    loadVacationBalance();
  };

  const deleteVacationRequest = async (id: string) => {
    const { error } = await supabase
      .from('vacation_requests')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Fout bij verwijderen');
      return;
    }

    toast.success('Vakantieaanvraag verwijderd');
    loadVacationRequests();
    loadVacationBalance();
  };

  // ============ UTILITY FUNCTIONS ============

  const getISOWeek = (date: Date) => {
    const target = new Date(date.valueOf());
    const dayNumber = (date.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNumber + 3);
    const firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) {
      target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
    }
    return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  };

  const calculateDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-500/20 text-gray-400';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400';
      case 'submitted': return 'bg-blue-500/20 text-blue-400';
      case 'approved': return 'bg-green-500/20 text-green-400';
      case 'declined': return 'bg-red-500/20 text-red-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Concept';
      case 'pending': return 'In afwachting';
      case 'submitted': return 'Ingediend';
      case 'approved': return 'Goedgekeurd';
      case 'declined': return 'Afgekeurd';
      default: return status;
    }
  };

  const notationToRealHours = (val: any): number => {
    if (val === '' || val === null || val === undefined) return 0;
    const num = parseFloat(val.toString());
    if (isNaN(num)) return 0;
    const hours = Math.floor(num);
    const minutePart = Math.round((num - hours) * 100);
    return hours + minutePart / 60;
  };

  const realHoursToNotation = (realHours: number): string => {
    const hours = Math.floor(realHours);
    const mins = Math.round((realHours - hours) * 60);
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  const calculateTotals = () => {
    const totals = {
      monday: 0,
      tuesday: 0,
      wednesday: 0,
      thursday: 0,
      friday: 0,
      saturday: 0,
      sunday: 0,
      total: 0
    };

    entries.forEach(entry => {
      totals.monday += notationToRealHours(entry.monday);
      totals.tuesday += notationToRealHours(entry.tuesday);
      totals.wednesday += notationToRealHours(entry.wednesday);
      totals.thursday += notationToRealHours(entry.thursday);
      totals.friday += notationToRealHours(entry.friday);
      totals.saturday += notationToRealHours(entry.saturday);
      totals.sunday += notationToRealHours(entry.sunday);
    });

    totals.total = totals.monday + totals.tuesday + totals.wednesday + totals.thursday +
                   totals.friday + totals.saturday + totals.sunday;

    return totals;
  };

  const formatTotalAsNotation = (realHours: number): string => {
    return realHoursToNotation(realHours);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="page-container max-w-[1600px] mx-auto">
      <div className="mb-6 print:hidden">
        <h1 className="page-title">Urenstaat & Verlof</h1>
        <p className="text-gray-400">Beheer uw urenregistratie, verlof en vakantiedagen</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 mb-6 border-b border-gray-700 print:hidden">
        <button
          onClick={() => setActiveTab('weekstaat')}
          className={`px-6 py-3 font-medium transition-colors flex items-center space-x-2 ${
            activeTab === 'weekstaat'
              ? 'text-purple-400 border-b-2 border-purple-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Briefcase className="w-5 h-5" />
          <span>Weekstaat</span>
        </button>
        <button
          onClick={() => setActiveTab('verlof')}
          className={`px-6 py-3 font-medium transition-colors flex items-center space-x-2 ${
            activeTab === 'verlof'
              ? 'text-purple-400 border-b-2 border-purple-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Umbrella className="w-5 h-5" />
          <span>Verlof</span>
        </button>
        <button
          onClick={() => setActiveTab('vakantie')}
          className={`px-6 py-3 font-medium transition-colors flex items-center space-x-2 ${
            activeTab === 'vakantie'
              ? 'text-purple-400 border-b-2 border-purple-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Sun className="w-5 h-5" />
          <span>Vakantiedagen</span>
        </button>
      </div>

      {/* Content based on active tab */}
      {activeTab === 'weekstaat' && (
        <div className="space-y-6">
          {/* Weekstaat List */}
          {!selectedWeekstaat && (
            <div className="card p-4 sm:p-6">
              <div className="card-header mb-6">
                <h2 className="section-title">Mijn Weekstaten</h2>
                <button onClick={createNewWeekstaat} className="btn-primary flex items-center space-x-2 min-h-[44px]">
                  <Plus className="w-5 h-5" />
                  <span>Nieuwe Weekstaat</span>
                </button>
              </div>

              <div className="space-y-3">
                {weekstaten.map(weekstaat => (
                  <div
                    key={weekstaat.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-[#2A303C] hover:bg-[#323944] transition-colors cursor-pointer"
                    onClick={() => loadWeekstaatDetails(weekstaat)}
                  >
                    <div className="flex items-center space-x-4">
                      <Calendar className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="font-medium text-white">
                          Week {weekstaat.week_number} - {weekstaat.year}
                        </p>
                        <p className="text-sm text-gray-400">
                          {new Date(weekstaat.created_at).toLocaleDateString('nl-NL')}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm ${getStatusColor(weekstaat.status)}`}>
                      {getStatusLabel(weekstaat.status)}
                    </span>
                  </div>
                ))}
                {weekstaten.length === 0 && (
                  <p className="text-center text-gray-400 py-8">
                    Nog geen weekstaten aangemaakt. Klik op "Nieuwe Weekstaat" om te beginnen.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Weekstaat Editor - continues in next message due to length */}
          {selectedWeekstaat && (
            <div className="space-y-6">
              {/* Print-only view with Excel-like styling */}
              <div className="hidden print:block weekstaat-print-container" style={{ padding: '10px', backgroundColor: 'white' }}>
                <style>{`
                  @media print {
                    @page {
                      margin: 10mm;
                    }
                    body {
                      margin: 0;
                      padding: 0;
                    }
                    .print-table {
                      width: 100%;
                      border-collapse: collapse;
                      font-family: Arial, sans-serif;
                      font-size: 9pt;
                    }
                    .print-table th,
                    .print-table td {
                      border: 1px solid #000;
                      padding: 4px 6px;
                      text-align: left;
                      color: #000 !important;
                    }
                    .print-table th {
                      background-color: #f0f0f0 !important;
                      font-weight: bold;
                      text-align: center;
                      font-size: 9pt;
                    }
                    .print-table td {
                      background-color: white !important;
                    }
                    .print-header {
                      margin-bottom: 15px;
                      display: flex;
                      justify-content: space-between;
                      align-items: flex-start;
                    }
                    .print-logo {
                      width: 120px;
                      height: auto;
                    }
                    .print-info {
                      text-align: right;
                    }
                    .print-info-table {
                      border-collapse: collapse;
                      margin-left: auto;
                      font-size: 9pt;
                    }
                    .print-info-table td {
                      border: 1px solid #000;
                      padding: 3px 8px;
                      color: #000 !important;
                    }
                    .print-info-table td:first-child {
                      font-weight: bold;
                      background-color: #f0f0f0 !important;
                    }
                    .print-totals-row {
                      background-color: #e0e0e0 !important;
                      font-weight: bold;
                    }
                    .print-day-cell {
                      text-align: center;
                      width: 50px;
                    }
                    .print-activity-cell {
                      min-width: 180px;
                    }
                    .print-description-cell {
                      min-width: 120px;
                      word-wrap: break-word;
                      white-space: normal;
                    }
                  }
                `}</style>

                {/* Header with logo and info */}
                <div className="print-header" style={{ marginBottom: '15px' }}>
                  <img src="/EWP-Logo_blauw.png" alt="EWP Logo" className="print-logo" />
                  <table className="print-info-table">
                    <tbody>
                      <tr>
                        <td>Medewerker:</td>
                        <td>{user.username}</td>
                      </tr>
                      <tr>
                        <td>Week:</td>
                        <td>{selectedWeekstaat.week_number}</td>
                      </tr>
                      <tr>
                        <td>Jaar:</td>
                        <td>{selectedWeekstaat.year}</td>
                      </tr>
                      <tr>
                        <td>Status:</td>
                        <td>{getStatusLabel(selectedWeekstaat.status)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <h2 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: '10px', color: '#000' }}>
                  Urenstaat Week {selectedWeekstaat.week_number} - {selectedWeekstaat.year}
                </h2>

                {/* Excel-like table */}
                <table className="print-table">
                  <thead>
                    <tr>
                      <th className="print-activity-cell">Activiteit</th>
                      <th className="print-description-cell">Omschrijving</th>
                      <th className="print-day-cell">Ma</th>
                      <th className="print-day-cell">Di</th>
                      <th className="print-day-cell">Wo</th>
                      <th className="print-day-cell">Do</th>
                      <th className="print-day-cell">Vr</th>
                      <th className="print-day-cell">Za</th>
                      <th className="print-day-cell">Zo</th>
                      <th className="print-day-cell">Totaal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry, index) => {
                      const rowTotal =
                        notationToRealHours(entry.monday) +
                        notationToRealHours(entry.tuesday) +
                        notationToRealHours(entry.wednesday) +
                        notationToRealHours(entry.thursday) +
                        notationToRealHours(entry.friday) +
                        notationToRealHours(entry.saturday) +
                        notationToRealHours(entry.sunday);

                      return (
                        <tr key={index}>
                          <td className="print-activity-cell">
                            {entry.activity_code} - {entry.activity_description}
                          </td>
                          <td className="print-description-cell">
                            {entry.workorder_number || '-'}
                          </td>
                          <td className="print-day-cell">{entry.monday === '' || entry.monday === 0 ? '-' : entry.monday}</td>
                          <td className="print-day-cell">{entry.tuesday === '' || entry.tuesday === 0 ? '-' : entry.tuesday}</td>
                          <td className="print-day-cell">{entry.wednesday === '' || entry.wednesday === 0 ? '-' : entry.wednesday}</td>
                          <td className="print-day-cell">{entry.thursday === '' || entry.thursday === 0 ? '-' : entry.thursday}</td>
                          <td className="print-day-cell">{entry.friday === '' || entry.friday === 0 ? '-' : entry.friday}</td>
                          <td className="print-day-cell">{entry.saturday === '' || entry.saturday === 0 ? '-' : entry.saturday}</td>
                          <td className="print-day-cell">{entry.sunday === '' || entry.sunday === 0 ? '-' : entry.sunday}</td>
                          <td className="print-day-cell">{formatTotalAsNotation(rowTotal)}</td>
                        </tr>
                      );
                    })}
                    {entries.length === 0 && (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: '20px' }}>
                          Geen uren geregistreerd
                        </td>
                      </tr>
                    )}
                    {entries.length > 0 && (() => {
                      const totals = calculateTotals();
                      return (
                        <tr className="print-totals-row">
                          <td colSpan={2} style={{ textAlign: 'right', fontWeight: 'bold' }}>TOTAAL:</td>
                          <td className="print-day-cell">{formatTotalAsNotation(totals.monday)}</td>
                          <td className="print-day-cell">{formatTotalAsNotation(totals.tuesday)}</td>
                          <td className="print-day-cell">{formatTotalAsNotation(totals.wednesday)}</td>
                          <td className="print-day-cell">{formatTotalAsNotation(totals.thursday)}</td>
                          <td className="print-day-cell">{formatTotalAsNotation(totals.friday)}</td>
                          <td className="print-day-cell">{formatTotalAsNotation(totals.saturday)}</td>
                          <td className="print-day-cell">{formatTotalAsNotation(totals.sunday)}</td>
                          <td className="print-day-cell">{formatTotalAsNotation(totals.total)}</td>
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>

                {/* Footer */}
                <div style={{ marginTop: '15px', fontSize: '8pt', color: '#666' }}>
                  <p>Afgedrukt op: {new Date().toLocaleDateString('nl-NL', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
              </div>

              <div className="card p-4 sm:p-6 print:hidden">
                <div className="card-header mb-6">
                  <div>
                    <h2 className="section-title">
                      Week {selectedWeekstaat.week_number} - {selectedWeekstaat.year}
                    </h2>
                    <span className={`inline-block px-3 py-1 rounded-full text-sm mt-2 ${getStatusColor(selectedWeekstaat.status)}`}>
                      {getStatusLabel(selectedWeekstaat.status)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={handlePrint}
                      className="btn-secondary flex items-center space-x-2 print:hidden"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Afdrukken</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedWeekstaat(null);
                        setEntries([]);
                      }}
                      className="btn-secondary print:hidden"
                    >
                      Terug
                    </button>
                  </div>
                </div>

                {selectedWeekstaat.status === 'rejected' && selectedWeekstaat.rejection_reason && (
                  <div className="mb-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg print:hidden">
                    <h3 className="text-red-400 font-semibold mb-2">Afgekeurd - Aanpassingen vereist</h3>
                    <p className="text-red-300 text-sm mb-1"><strong>Reden:</strong></p>
                    <p className="text-red-200">{selectedWeekstaat.rejection_reason}</p>
                    <p className="text-gray-400 text-sm mt-2">Pas de weekstaat aan en dien deze opnieuw in.</p>
                  </div>
                )}

                {(selectedWeekstaat.status === 'draft' || selectedWeekstaat.status === 'rejected') && (
                  <div className="mb-4 flex items-center justify-between print:hidden">
                    <button onClick={addEntry} className="btn-secondary flex items-center space-x-2">
                      <Plus className="w-4 h-4" />
                      <span>Regel toevoegen</span>
                    </button>
                    <div className="flex space-x-3">
                      <button
                        onClick={saveWeekstaat}
                        disabled={loading}
                        className="btn-secondary flex items-center space-x-2"
                      >
                        <Save className="w-4 h-4" />
                        <span>Opslaan</span>
                      </button>
                      <button
                        onClick={submitWeekstaat}
                        disabled={entries.length === 0}
                        className="btn-primary flex items-center space-x-2"
                      >
                        <Send className="w-4 h-4" />
                        <span>{selectedWeekstaat.status === 'rejected' ? 'Opnieuw indienen' : 'Indienen'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="table-container">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-700">
                            <th className="text-left p-2 text-gray-400 text-sm min-w-[250px]">Activiteit</th>
                            <th className="text-left p-2 text-gray-400 text-sm">Project nr.</th>
                            <th className="text-left p-2 text-gray-400 text-sm">Omschrijving</th>
                            {(() => {
                              const dayLabels = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];
                              const weekDates = selectedWeekstaat ? getWeekDates(selectedWeekstaat.week_number, selectedWeekstaat.year) : [];
                              return dayLabels.map((label, i) => (
                                <th key={label} className="text-center p-2 text-gray-400 text-sm">
                                  <div>{label}</div>
                                  {weekDates[i] && (
                                    <div className="text-xs text-gray-500 font-normal">
                                      {weekDates[i].getDate()}/{weekDates[i].getMonth() + 1}
                                    </div>
                                  )}
                                </th>
                              ));
                            })()}
                            <th className="text-center p-2 text-gray-400 text-sm"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {entries.map((entry, index) => (
                            <tr key={index} className="border-b border-gray-800">
                              <td className="p-2">
                                {selectedWeekstaat.status === 'draft' || selectedWeekstaat.status === 'rejected' ? (
                                  <select
                                    value={entry.activity_code}
                                    onChange={(e) => {
                                      const selectedCode = ACTIVITY_CODES.find(c => c.code === e.target.value);
                                      const newEntries = [...entries];
                                      newEntries[index] = {
                                        ...newEntries[index],
                                        activity_code: e.target.value,
                                        activity_description: selectedCode?.description || '',
                                        ...(isProjectActivity(e.target.value) ? {} : { project_number: '' })
                                      };
                                      setEntries(newEntries);
                                    }}
                                    className="w-full px-3 py-2 bg-[#2A303C] border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
                                  >
                                    {ACTIVITY_CODES.map(code => (
                                      <option key={code.code} value={code.code}>
                                        {code.code} - {code.description}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className="text-white">{entry.activity_code} - {entry.activity_description}</span>
                                )}
                              </td>
                              <td className="p-2">
                                {selectedWeekstaat.status === 'draft' || selectedWeekstaat.status === 'rejected' ? (
                                  isProjectActivity(entry.activity_code) ? (
                                    <div>
                                      <input
                                        type="text"
                                        value={entry.project_number || ''}
                                        onChange={(e) => updateEntry(index, 'project_number', e.target.value)}
                                        className={`input-field text-sm ${isMissingProjectNumber(entry) ? 'border-red-500 focus:border-red-500' : ''}`}
                                        placeholder="Project nr. *"
                                      />
                                      {isMissingProjectNumber(entry) && (
                                        <p className="mt-1 text-xs text-red-400">Verplicht</p>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="block px-3 py-2 text-sm text-gray-500" title="Deze activiteit kan niet aan een project gekoppeld worden">n.v.t.</span>
                                  )
                                ) : (
                                  <span className="text-white">{entry.project_number || '-'}</span>
                                )}
                              </td>
                              <td className="p-2">
                                {selectedWeekstaat.status === 'draft' || selectedWeekstaat.status === 'rejected' ? (
                                  <input
                                    type="text"
                                    value={entry.workorder_number}
                                    onChange={(e) => updateEntry(index, 'workorder_number', e.target.value)}
                                    className="input-field text-sm"
                                    placeholder="Omschrijving"
                                  />
                                ) : (
                                  <span className="text-white">{entry.workorder_number || '-'}</span>
                                )}
                              </td>
                              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                                const rawVal = entry[day as keyof WeekstaatEntry];
                                const numVal = typeof rawVal === 'number' ? rawVal : (parseFloat(rawVal?.toString() || '0') || 0);
                                const hoursPart = Math.floor(numVal);
                                const minsPart = Math.round((numVal - hoursPart) * 100);
                                const validMins = [0, 15, 30, 45].includes(minsPart) ? minsPart : 0;
                                return (
                                <td key={day} className="p-2">
                                  {selectedWeekstaat.status === 'draft' || selectedWeekstaat.status === 'rejected' ? (
                                    <div className="flex items-center gap-0.5">
                                      <input
                                        type="number"
                                        min="0"
                                        max="24"
                                        value={rawVal === 0 || rawVal === '' || rawVal === null || rawVal === undefined ? '' : hoursPart}
                                        onChange={(e) => {
                                          const h = e.target.value === '' ? 0 : (parseInt(e.target.value) || 0);
                                          const combined = h + validMins / 100;
                                          updateEntry(index, day, combined === 0 ? '' : combined);
                                        }}
                                        placeholder="0"
                                        className="input-field text-sm text-center w-14"
                                      />
                                      <span className="text-gray-400 text-xs">:</span>
                                      <select
                                        value={rawVal === 0 || rawVal === '' || rawVal === null || rawVal === undefined ? 0 : validMins}
                                        onChange={(e) => {
                                          const m = parseInt(e.target.value);
                                          const combined = hoursPart + m / 100;
                                          updateEntry(index, day, combined === 0 ? '' : combined);
                                        }}
                                        className="input-field text-sm text-center w-14 appearance-none"
                                      >
                                        <option value={0}>00</option>
                                        <option value={15}>15</option>
                                        <option value={30}>30</option>
                                        <option value={45}>45</option>
                                      </select>
                                    </div>
                                  ) : (
                                    <span className="text-white text-center block">{numVal ? realHoursToNotation(notationToRealHours(numVal)) : '-'}</span>
                                  )}
                                </td>
                                );
                              })}
                              {(selectedWeekstaat.status === 'draft' || selectedWeekstaat.status === 'rejected') && (
                                <td className="p-2 text-center">
                                  <button
                                    onClick={() => deleteEntry(index)}
                                    className="text-red-400 hover:text-red-300"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                          {/* Totals Row */}
                          {entries.length > 0 && (
                            <tr className="bg-purple-500/10 font-semibold">
                              <td colSpan={3} className="p-2 text-right text-white">Totaal:</td>
                              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                                const totals = calculateTotals();
                                return (
                                  <td key={day} className="p-2 text-center text-white">
                                    {formatTotalAsNotation(totals[day as keyof typeof totals])}
                                  </td>
                                );
                              })}
                              <td className="p-2 text-center text-purple-400">
                                {formatTotalAsNotation(calculateTotals().total)}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VERLOF TAB - Due to length, continuing in a logical break point */}

      {activeTab === 'verlof' && (
        <div className="space-y-6">
          <div className="card p-4 sm:p-6">
            <div className="card-header mb-6">
              <h2 className="section-title">Verlofaanvragen</h2>
              <button onClick={() => setShowLeaveForm(true)} className="btn-primary flex items-center space-x-2 min-h-[44px]">
                <Plus className="w-5 h-5" />
                <span>Nieuwe Aanvraag</span>
              </button>
            </div>

            <div className="space-y-3">
              {leaveRequests.map(request => (
                <div key={request.id} className="p-4 rounded-lg bg-[#2A303C] flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className={`px-3 py-1 rounded-full text-sm ${getStatusColor(request.status)}`}>
                        {getStatusLabel(request.status)}
                      </span>
                      <span className="font-medium text-white">
                        {LEAVE_TYPES.find(t => t.code === request.leave_type)?.label}
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">
                      {request.is_partial_day ? (
                        <>
                          {new Date(request.start_date).toLocaleDateString('nl-NL')} van {request.start_time?.substring(0, 5)} tot {request.end_time?.substring(0, 5)}
                          {request.hours_count && ` (${request.hours_count} uur)`}
                        </>
                      ) : (
                        <>
                          {new Date(request.start_date).toLocaleDateString('nl-NL')} - {new Date(request.end_date).toLocaleDateString('nl-NL')}
                          ({request.days_count} {request.days_count === 1 ? 'dag' : 'dagen'})
                        </>
                      )}
                    </p>
                    {request.description && (
                      <p className="text-sm text-gray-500 mt-1">{request.description}</p>
                    )}
                    {request.status === 'declined' && request.rejection_reason && (
                      <p className="text-sm text-red-400 mt-2">Reden afwijzing: {request.rejection_reason}</p>
                    )}
                  </div>
                  {request.status === 'pending' && (
                    <button
                      onClick={() => deleteLeaveRequest(request.id)}
                      className="text-red-400 hover:text-red-300 ml-4"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
              {leaveRequests.length === 0 && (
                <p className="text-center text-gray-400 py-8">
                  Nog geen verlofaanvragen ingediend.
                </p>
              )}
            </div>
          </div>

          {/* Leave Form Modal */}
          {showLeaveForm && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
              <div className="bg-[#1e2836] rounded-lg shadow-xl max-w-2xl w-full p-6">
                <h3 className="text-xl font-bold text-white mb-4">Nieuwe Verlofaanvraag</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Type Verlof</label>
                    <select
                      value={leaveForm.leave_type}
                      onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}
                      className="input-field"
                    >
                      {LEAVE_TYPES.map(type => (
                        <option key={type.code} value={type.code}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center space-x-3 p-3 bg-[#2A303C] rounded-lg">
                    <input
                      type="checkbox"
                      id="partial-day"
                      checked={leaveForm.is_partial_day}
                      onChange={(e) => setLeaveForm({ ...leaveForm, is_partial_day: e.target.checked })}
                      className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <label htmlFor="partial-day" className="text-sm text-gray-300 cursor-pointer">
                      Gedeeltelijke dag (bijv. tandarts, doktersafspraak)
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-400 mb-2">
                        {leaveForm.is_partial_day ? 'Datum' : 'Startdatum'}
                      </label>
                      <input
                        type="date"
                        value={leaveForm.start_date}
                        onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    {!leaveForm.is_partial_day && (
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Einddatum</label>
                        <input
                          type="date"
                          value={leaveForm.end_date}
                          onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })}
                          className="input-field"
                        />
                      </div>
                    )}
                  </div>

                  {leaveForm.is_partial_day && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Van (tijd)</label>
                        <input
                          type="time"
                          value={leaveForm.start_time}
                          onChange={(e) => setLeaveForm({ ...leaveForm, start_time: e.target.value })}
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Tot (tijd)</label>
                        <input
                          type="time"
                          value={leaveForm.end_time}
                          onChange={(e) => setLeaveForm({ ...leaveForm, end_time: e.target.value })}
                          className="input-field"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Toelichting (optioneel)</label>
                    <textarea
                      value={leaveForm.description}
                      onChange={(e) => setLeaveForm({ ...leaveForm, description: e.target.value })}
                      className="input-field"
                      rows={3}
                      placeholder="Extra informatie..."
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowLeaveForm(false);
                      setLeaveForm({ leave_type: 'sick', start_date: '', end_date: '', is_partial_day: false, start_time: '', end_time: '', description: '' });
                    }}
                    className="btn-secondary"
                  >
                    Annuleren
                  </button>
                  <button
                    onClick={submitLeaveRequest}
                    className="btn-primary"
                  >
                    Indienen
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VAKANTIE TAB */}
      {activeTab === 'vakantie' && (
        <div className="space-y-6">
          {/* Vacation Balance Card */}
          {vacationBalance && (
            <div className="card p-6 bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/20">
              <h2 className="text-xl font-semibold text-white mb-4">Vakantiedagen Saldo {vacationBalance.year}</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-3xl font-bold text-purple-400">{vacationBalance.total_days}</p>
                  <p className="text-sm text-gray-400 mt-1">Totaal</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-green-400">{vacationBalance.available_days}</p>
                  <p className="text-sm text-gray-400 mt-1">Beschikbaar</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-yellow-400">{vacationBalance.pending_days}</p>
                  <p className="text-sm text-gray-400 mt-1">In afwachting</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-gray-400">{vacationBalance.used_days}</p>
                  <p className="text-sm text-gray-400 mt-1">Gebruikt</p>
                </div>
              </div>
            </div>
          )}

          {!vacationBalance && (
            <div className="card p-6 text-center text-gray-400">
              <p>Geen vakantiedagen saldo beschikbaar. Neem contact op met de administratie.</p>
            </div>
          )}

          {/* Vacation Requests */}
          <div className="card p-4 sm:p-6">
            <div className="card-header mb-6">
              <h2 className="section-title">Vakantieaanvragen</h2>
              <button
                onClick={() => setShowVacationForm(true)}
                className="btn-primary flex items-center space-x-2"
                disabled={!vacationBalance || vacationBalance.available_days <= 0}
              >
                <Plus className="w-5 h-5" />
                <span>Nieuwe Aanvraag</span>
              </button>
            </div>

            <div className="space-y-3">
              {vacationRequests.map(request => (
                <div key={request.id} className="p-4 rounded-lg bg-[#2A303C] flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className={`px-3 py-1 rounded-full text-sm ${getStatusColor(request.status)}`}>
                        {getStatusLabel(request.status)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300 font-medium">
                      {new Date(request.start_date).toLocaleDateString('nl-NL')} - {new Date(request.end_date).toLocaleDateString('nl-NL')}
                      ({request.days_count} {request.days_count === 1 ? 'dag' : 'dagen'})
                    </p>
                    {request.description && (
                      <p className="text-sm text-gray-500 mt-1">{request.description}</p>
                    )}
                    {request.status === 'declined' && request.rejection_reason && (
                      <p className="text-sm text-red-400 mt-2">Reden afwijzing: {request.rejection_reason}</p>
                    )}
                  </div>
                  {request.status === 'pending' && (
                    <button
                      onClick={() => deleteVacationRequest(request.id)}
                      className="text-red-400 hover:text-red-300 ml-4"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
              {vacationRequests.length === 0 && (
                <p className="text-center text-gray-400 py-8">
                  Nog geen vakantieaanvragen ingediend.
                </p>
              )}
            </div>
          </div>

          {/* Vacation Form Modal */}
          {showVacationForm && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
              <div className="bg-[#1e2836] rounded-lg shadow-xl max-w-2xl w-full p-6">
                <h3 className="text-xl font-bold text-white mb-4">Nieuwe Vakantieaanvraag</h3>

                {vacationBalance && (
                  <div className="mb-4 p-3 bg-purple-500/10 rounded-lg">
                    <p className="text-sm text-gray-300">
                      Beschikbare vakantiedagen: <span className="font-bold text-purple-400">{vacationBalance.available_days}</span>
                    </p>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-400 mb-2">Startdatum</label>
                      <input
                        type="date"
                        value={vacationForm.start_date}
                        onChange={(e) => setVacationForm({ ...vacationForm, start_date: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-400 mb-2">Einddatum</label>
                      <input
                        type="date"
                        value={vacationForm.end_date}
                        onChange={(e) => setVacationForm({ ...vacationForm, end_date: e.target.value })}
                        className="input-field"
                      />
                    </div>
                  </div>

                  {vacationForm.start_date && vacationForm.end_date && (
                    <div className="p-3 bg-blue-500/10 rounded-lg">
                      <p className="text-sm text-gray-300">
                        Aantal dagen: <span className="font-bold text-blue-400">
                          {calculateDays(vacationForm.start_date, vacationForm.end_date)}
                        </span>
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Toelichting (optioneel)</label>
                    <textarea
                      value={vacationForm.description}
                      onChange={(e) => setVacationForm({ ...vacationForm, description: e.target.value })}
                      className="input-field"
                      rows={3}
                      placeholder="Extra informatie..."
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowVacationForm(false);
                      setVacationForm({ start_date: '', end_date: '', description: '' });
                    }}
                    className="btn-secondary"
                  >
                    Annuleren
                  </button>
                  <button
                    onClick={submitVacationRequest}
                    className="btn-primary"
                  >
                    Indienen
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
