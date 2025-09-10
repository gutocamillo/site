import { useState, useEffect, useCallback } from 'react';
import { Calendar, momentLocalizer, View, Views, SlotInfo } from 'react-big-calendar';
import moment from 'moment';
import 'moment/locale/pt-br';
import 'moment-timezone';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import {
  collection,
  addDoc,
  onSnapshot,
  Timestamp,
  query,
  orderBy,
  deleteDoc,
  doc,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { Calendar as CalendarIcon, Clock, Plus, Wifi, WifiOff, X, Trash2, Eye } from 'lucide-react';
import { testFirebaseCoreConnection, testAgendaCollection } from '../../utils/testFirebaseConnection';

// Configurar moment para português
moment.locale('pt-br');
moment.tz.setDefault('America/Sao_Paulo');
const localizer = momentLocalizer(moment);

interface AgendaEvent {
  id: string;
  title: string;          // subject
  start: Date;
  end: Date;
  calendar_name?: string; // nome do calendário / profissional
  location?: string;      // local do atendimento
}

interface CreateForm {
  subject: string;
  calendar_name: string;
  location: string;
  start: string; // datetime-local
  end: string;   // datetime-local
}

const OTHER_VALUE = '__other__';

const AgendaPage = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>(Views.MONTH);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [firebaseConnected, setFirebaseConnected] = useState<boolean | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<AgendaEvent | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Profissionais a partir dos nomes de calendário já existentes
  const [calendars, setCalendars] = useState<string[]>([]);
  const [useCustomCalendarName, setUseCustomCalendarName] = useState(false);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState<CreateForm>({
    subject: '',
    calendar_name: '',
    location: '',
    start: '',
    end: '',
  });

  // helpers para datetime-local
  const toInputValue = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    // Tratar a data como já sendo em horário local (Brasília)
    const brasiliaDate = moment(d);
    const yyyy = brasiliaDate.year();
    const mm = pad(brasiliaDate.month() + 1);
    const dd = pad(brasiliaDate.date());
    const hh = pad(brasiliaDate.hour());
    const mi = pad(brasiliaDate.minute());
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
  };
  const fromInputValue = (s: string) => {
    // Interpretar como horário local (já em Brasília)
    return moment(s).toDate();
  };

  // Carregar eventos (realtime) do Firestore
  const loadEvents = useCallback(() => {
    try {
      setIsLoading(true);
      const agendaRef = collection(db, 'outlook_calendar_events');
      const qy = query(agendaRef, orderBy('start', 'asc'));
      const unsub = onSnapshot(
        qy,
        (snapshot) => {
          const toDate = (v: any) => {
            if (v?.toDate) {
              // Se é um Timestamp do Firebase, já está em UTC
              return v.toDate();
            } else if (typeof v === 'string') {
              // Se é uma string ISO, interpretar como UTC e não converter
              return new Date(v);
            } else {
              return new Date(v);
            }
          };
          const list: AgendaEvent[] = snapshot.docs.map((d) => {
            const x: any = d.data();
            return {
              id: d.id,
              title: String(x.subject || ''),
              start: toDate(x.start),
              end: toDate(x.end),
              calendar_name: x.calendar_name || '',
              location: x.location || '',
            };
          });

          // extrai nomes de calendários existentes
          const names = Array.from(
            new Set(
              list
                .map((e) => (e.calendar_name || '').trim())
                .filter((n) => n.length > 0)
            )
          ).sort((a, b) => a.localeCompare(b, 'pt-BR'));

          setCalendars(names);
          setEvents(list);
          setFirebaseConnected(true);
          setIsLoading(false);
        },
        (err) => {
          console.error('Erro ao escutar agenda:', err);
          toast.error('Erro ao carregar agenda');
          setFirebaseConnected(false);
          setIsLoading(false);
        }
      );
      return unsub;
    } catch (error) {
      console.error('Erro ao carregar eventos:', error);
      toast.error('Erro ao carregar agenda');
      setFirebaseConnected(false);
      setIsLoading(false);
      return () => {};
    }
  }, []);

  // Testar conexão Firebase
  const handleTestFirebaseConnection = async () => {
    try {
      setTestingConnection(true);
      toast.info('Testando conexão Firebase...');
      const basicConnection = await testFirebaseCoreConnection();
      const agendaCollection = await testAgendaCollection();
      if (basicConnection && agendaCollection) {
        setFirebaseConnected(true);
        toast.success('✅ Conexão Firebase funcionando perfeitamente!');
      } else {
        setFirebaseConnected(false);
        toast.error('❌ Problemas na conexão Firebase');
      }
    } catch (error) {
      console.error('Erro no teste de conexão:', error);
      setFirebaseConnected(false);
      toast.error('❌ Erro ao testar conexão Firebase');
    } finally {
      setTestingConnection(false);
    }
  };

  useEffect(() => {
    const unsub = loadEvents();
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [loadEvents]);

  // Abrir modal ao selecionar um intervalo
  const handleSelectSlot = useCallback(
    ({ start, end }: SlotInfo) => {
      if (!user) {
        toast.error('Você precisa estar logado para criar eventos');
        return;
      }
      const s = start as Date;
      const e = end as Date;
      setForm({
        subject: '',
        calendar_name: '',
        location: '',
        start: toInputValue(s),
        end: toInputValue(e),
      });
      setUseCustomCalendarName(false);
      setShowCreateModal(true);
    },
    [user]
  );

  // Salvar novo evento
  const handleCreateSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!user) return;

    let { subject, calendar_name, location, start, end } = form;

    if (!subject.trim()) {
      toast.error('Informe o nome do paciente (subject)');
      return;
    }
    if (useCustomCalendarName && !calendar_name.trim()) {
      toast.error('Informe o nome do calendário/profissional');
      return;
    }
    if (!useCustomCalendarName && calendars.length > 0 && !calendar_name) {
      toast.error('Selecione um calendário/profissional');
      return;
    }

    const dStart = fromInputValue(start);
    const dEnd = fromInputValue(end);
    if (isNaN(dStart.getTime()) || isNaN(dEnd.getTime())) {
      toast.error('Datas inválidas');
      return;
    }
    if (dEnd <= dStart) {
      toast.error('O fim precisa ser depois do início');
      return;
    }

    try {
      const agendaRef = collection(db, 'outlook_calendar_events');
      await addDoc(agendaRef, {
        subject: subject.trim(),
        start: dStart.toISOString(),
        end: dEnd.toISOString(),
        calendar_name: calendar_name.trim(),
        location: (location || '').trim(),
        createdAt: Timestamp.now(),
        createdBy: user.uid,
      });
      toast.success('Evento criado com sucesso!');
      setShowCreateModal(false);
    } catch (error) {
      console.error('Erro ao criar evento:', error);
      toast.error('Erro ao criar evento');
    }
  };

  // Clique em evento existente
  const handleSelectEvent = useCallback((event: AgendaEvent) => {
    setSelectedEvent(event);
    setShowEventModal(true);
  }, []);

  // Função para excluir evento
  const handleDeleteEvent = async (eventId: string) => {
    if (!user) {
      toast.error('Você precisa estar logado para excluir eventos');
      return;
    }

    try {
      setIsDeleting(true);
      const eventRef = doc(db, 'outlook_calendar_events', eventId);
      await deleteDoc(eventRef);
      
      toast.success('Evento excluído com sucesso!');
      setShowDeleteConfirm(null);
      setShowEventModal(false);
      setSelectedEvent(null);
    } catch (error) {
      console.error('Erro ao excluir evento:', error);
      toast.error('Erro ao excluir evento');
    } finally {
      setIsDeleting(false);
    }
  };

  // Mensagens/formatos
  const messages = {
    allDay: 'Dia inteiro',
    previous: 'Anterior',
    next: 'Próximo',
    today: 'Hoje',
    month: 'Mês',
    week: 'Semana',
    day: 'Dia',
    agenda: 'Agenda',
    date: 'Data',
    time: 'Hora',
    event: 'Evento',
    noEventsInRange: 'Não há eventos neste período',
    showMore: (total: number) => `+ Ver mais (${total})`,
  };

  const formats = {
    monthHeaderFormat: 'MMMM YYYY',
    dayHeaderFormat: (date: Date) => moment.tz(date, 'America/Sao_Paulo').format('dddd, DD [de] MMMM'),
    dayRangeHeaderFormat: ({ start, end }: { start: Date; end: Date }) =>
      `${moment.tz(start, 'America/Sao_Paulo').format('DD MMM')} - ${moment.tz(end, 'America/Sao_Paulo').format('DD MMM YYYY')}`,
    agendaHeaderFormat: ({ start, end }: { start: Date; end: Date }) =>
      `${moment.tz(start, 'America/Sao_Paulo').format('DD MMM')} - ${moment.tz(end, 'America/Sao_Paulo').format('DD MMM YYYY')}`,
    selectRangeFormat: ({ start, end }: { start: Date; end: Date }) =>
      `${moment.tz(start, 'America/Sao_Paulo').format('DD/MM')} - ${moment.tz(end, 'America/Sao_Paulo').format('DD/MM')}`,
    agendaDateFormat: (date: Date) => moment.tz(date, 'America/Sao_Paulo').format('DD/MM'),
    agendaTimeFormat: (date: Date) => moment.tz(date, 'America/Sao_Paulo').format('HH:mm'),
    agendaTimeRangeFormat: ({ start, end }: { start: Date; end: Date }) =>
      `${moment.tz(start, 'America/Sao_Paulo').format('HH:mm')} - ${moment.tz(end, 'America/Sao_Paulo').format('HH:mm')}`,
  };

  const eventStyleGetter = () => ({
    style: {
      backgroundColor: '#2563eb',
      borderRadius: '4px',
      opacity: 0.8,
      color: 'white',
      border: '0px',
      display: 'block',
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando agenda...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <CalendarIcon className="w-8 h-8 text-primary-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Agenda</h1>
                <p className="text-gray-600">Gerencie compromissos e eventos</p>
                {firebaseConnected !== null && (
                  <div className="flex items-center mt-1">
                    {firebaseConnected ? (
                      <div className="flex items-center text-green-600">
                        <Wifi className="w-3 h-3 mr-1" />
                        <span className="text-xs">Firebase conectado</span>
                      </div>
                    ) : (
                      <div className="flex items-center text-red-600">
                        <WifiOff className="w-3 h-3 mr-1" />
                        <span className="text-xs">Firebase desconectado</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={handleTestFirebaseConnection}
                disabled={testingConnection}
                className={`inline-flex items-center px-3 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${
                  testingConnection
                    ? 'bg-gray-400 cursor-not-allowed'
                    : firebaseConnected
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {testingConnection ? (
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2"></div>
                ) : firebaseConnected ? (
                  <Wifi className="w-3 h-3 mr-2" />
                ) : (
                  <WifiOff className="w-3 h-3 mr-2" />
                )}
                {testingConnection ? 'Testando...' : 'Testar Firebase'}
              </button>

              <div className="flex items-center text-sm text-gray-600">
                <Clock className="w-4 h-4 mr-1" />
                <span>{events.length} eventos</span>
              </div>

              <div className="bg-primary-50 border border-primary-200 rounded-lg px-3 py-2">
                <div className="flex items-center text-sm text-primary-700">
                  <Plus className="w-4 h-4 mr-1" />
                  <span>Clique e arraste no calendário para criar evento</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar */}
      <div className="container mx-auto px-4 py-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div style={{ height: '80vh' }}>
            <Calendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              titleAccessor="title"
              view={currentView}
              onView={setCurrentView}
              date={currentDate}
              onNavigate={setCurrentDate}
              onSelectSlot={handleSelectSlot}
              onSelectEvent={handleSelectEvent}
              selectable={true}
              popup={true}
              messages={messages}
              formats={formats}
              eventPropGetter={eventStyleGetter}
              culture="pt-BR"
              views={[Views.MONTH, Views.WEEK, Views.DAY, Views.AGENDA]}
              defaultView={Views.MONTH}
              step={30}
              timeslots={2}
              min={new Date(2024, 0, 1, 7, 0)}
              max={new Date(2024, 0, 1, 22, 0)}
              dayLayoutAlgorithm="no-overlap"
              className="agenda-calendar"
            />
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-xl mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">Novo Evento</h3>
              <button
                className="text-gray-400 hover:text-gray-600"
                onClick={() => setShowCreateModal(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="px-6 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Paciente (subject)</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Profissional / Calendário (calendar_name)
                  </label>

                  {calendars.length > 0 && !useCustomCalendarName ? (
                    <select
                      className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 bg-white"
                      value={form.calendar_name}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === OTHER_VALUE) {
                          setUseCustomCalendarName(true);
                          setForm((f) => ({ ...f, calendar_name: '' }));
                        } else {
                          setForm((f) => ({ ...f, calendar_name: val }));
                        }
                      }}
                    >
                      <option value="">Selecione</option>
                      {calendars.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      <option value={OTHER_VALUE}>(digitar outro)</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="Ex.: Humberto, Larissa, Calendar..."
                      className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      value={form.calendar_name}
                      onChange={(e) => setForm((f) => ({ ...f, calendar_name: e.target.value }))}
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Local (location)</label>
                  <input
                    type="text"
                    className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Início</label>
                  <input
                    type="datetime-local"
                    className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    value={form.start}
                    onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Fim</label>
                  <input
                    type="datetime-local"
                    className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    value={form.end}
                    onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Evento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Details Modal */}
      {showEventModal && selectedEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">Detalhes do Evento</h3>
              <button
                className="text-gray-400 hover:text-gray-600"
                onClick={() => setShowEventModal(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-4 space-y-6">
              {/* Informações Principais */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-blue-900 mb-3 flex items-center">
                  <Eye className="w-5 h-5 mr-2" />
                  Informações do Evento
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Paciente/Título</label>
                    <p className="text-sm text-gray-900 font-medium">{selectedEvent.title}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Profissional</label>
                    <p className="text-sm text-gray-900">{selectedEvent.calendar_name || 'Não informado'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Local</label>
                    <p className="text-sm text-gray-900">{selectedEvent.location || 'Não informado'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">ID do Evento</label>
                    <p className="text-xs text-gray-600 font-mono">{selectedEvent.id}</p>
                  </div>
                </div>
              </div>

              {/* Horários */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-green-900 mb-3 flex items-center">
                  <Clock className="w-5 h-5 mr-2" />
                  Horários (Brasília)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Data</label>
                    <p className="text-sm text-gray-900 font-medium">
                      {moment(selectedEvent.start).format('DD/MM/YYYY')}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Início</label>
                    <p className="text-sm text-gray-900 font-medium">
                      {moment(selectedEvent.start).format('HH:mm')}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Fim</label>
                    <p className="text-sm text-gray-900 font-medium">
                      {moment(selectedEvent.end).format('HH:mm')}
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-green-300">
                  <label className="block text-sm font-medium text-gray-700">Duração</label>
                  <p className="text-sm text-gray-900">
                    {Math.round(
                      (moment(selectedEvent.end).valueOf() - 
                       moment(selectedEvent.start).valueOf()) / (1000 * 60)
                    )} minutos
                  </p>
                </div>
              </div>

              {/* Ações */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-red-900 mb-3 flex items-center">
                  <Trash2 className="w-5 h-5 mr-2" />
                  Ações Perigosas
                </h4>
                <p className="text-sm text-red-700 mb-4">
                  Excluir este evento irá removê-lo permanentemente do sistema. Esta ação não pode ser desfeita.
                </p>
                <button
                  onClick={() => setShowDeleteConfirm(selectedEvent.id)}
                  className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir Evento
                </button>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowEventModal(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-red-900">Confirmar Exclusão</h3>
            </div>

            <div className="px-6 py-4">
              <div className="flex items-center mb-4">
                <Trash2 className="w-8 h-8 text-red-600 mr-3" />
                <div>
                  <p className="text-gray-900 font-medium">Tem certeza que deseja excluir este evento?</p>
                  <p className="text-sm text-gray-600">Esta ação não pode ser desfeita.</p>
                </div>
              </div>

              {selectedEvent && (
                <div className="bg-gray-50 rounded-lg p-3 mb-4">
                  <p className="text-sm text-gray-700">
                    <strong>Evento:</strong> {selectedEvent.title}
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Data:</strong> {moment.tz(selectedEvent.start, 'America/Sao_Paulo').format('DD/MM/YYYY HH:mm')}
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Profissional:</strong> {selectedEvent.calendar_name || 'Não informado'}
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-800"
                disabled={isDeleting}
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDeleteEvent(showDeleteConfirm)}
                disabled={isDeleting}
                className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Excluindo...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Confirmar Exclusão
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgendaPage;
