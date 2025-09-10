import { useState, useEffect } from 'react';
import { collection, query, getDocs, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { toast } from 'react-toastify';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, parseISO
} from 'date-fns';
import moment from 'moment-timezone';
import { ptBR } from 'date-fns/locale';

interface AgendaEvent {
  id: string;
  title: string;        // subject
  start: string;        // ISO
  end: string;          // ISO
  createdAt: Timestamp;
  createdBy: string;
  doctorName?: string;  // calendar_name
  location?: string;    // location (novo)
}

interface ReportData {
  totalEvents: number;
  dailyData: Array<{ date: string; count: number }>;
  doctorData: Array<{ name: string; value: number }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const AgendaReports = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [filterMonth, setFilterMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [showAllMonths, setShowAllMonths] = useState(false); // NOVO

  useEffect(() => {
    loadEvents();
  }, [filterMonth, showAllMonths]);

  const loadEvents = async () => {
    try {
      setIsLoading(true);
      const agendaRef = collection(db, 'outlook_calendar_events');
      const qy = query(agendaRef, orderBy('start', 'desc'));
      const snapshot = await getDocs(qy);

      const toISO = (v: any) => (v?.toDate ? v.toDate().toISOString() : String(v));

      const eventsData: AgendaEvent[] = snapshot.docs.map((doc) => {
        const x: any = doc.data();
        return {
          id: doc.id,
          title: String(x.subject || ''),
          start: x.start?.toDate ? x.start.toDate().toISOString() : String(x.start),
          end: x.end?.toDate ? x.end.toDate().toISOString() : String(x.end),
          createdAt: x.createdAt || Timestamp.now(),
          createdBy: x.createdBy || '',
          doctorName: String(x.calendar_name || ''),
          location: String(x.location || ''),
        } as AgendaEvent;
      });

      setEvents(eventsData);
      processReportData(eventsData);
    } catch (error) {
      console.error('Erro ao carregar eventos:', error);
      toast.error('Erro ao carregar relatórios da agenda');
    } finally {
      setIsLoading(false);
    }
  };

  const processReportData = (allEvents: AgendaEvent[]) => {
    let filteredEvents = allEvents;

    // Usar eventos como estão (já em horário correto)
    const eventsWithBrasiliaTime = allEvents;

    // Período
    let startDate: Date;
    let endDate: Date;

    if (showAllMonths) {
      // Usa todo o range disponível
      if (eventsWithBrasiliaTime.length === 0) {
        startDate = startOfMonth(new Date());
        endDate = endOfMonth(new Date());
      } else {
        const starts = eventsWithBrasiliaTime.map((e) => parseISO(e.start).getTime());
        const ends = eventsWithBrasiliaTime.map((e) => parseISO(e.end).getTime());
        startDate = new Date(Math.min(...starts));
        endDate = new Date(Math.max(...ends));
      }
    } else {
      const [year, month] = filterMonth.split('-').map(Number);
      startDate = startOfMonth(new Date(year, month - 1));
      endDate = endOfMonth(new Date(year, month - 1));
      filteredEvents = allEvents.filter((event) => {
        const eventStart = parseISO(event.start);
        return eventStart >= startDate && eventStart <= endDate;
      });
    }

    // Série diária (pode ser longa se houver anos de dados; mas atende ao pedido de "todo calendário")
    const dailyEventsMap: Record<string, number> = eachDayOfInterval({ start: startDate, end: endDate })
      .reduce((acc, day) => {
        acc[format(day, 'yyyy-MM-dd')] = 0;
        return acc;
      }, {} as Record<string, number>);

    filteredEvents.forEach((event) => {
      const key = format(parseISO(event.start), 'yyyy-MM-dd');
      if (dailyEventsMap[key] !== undefined) dailyEventsMap[key]++;
    });

    const dailyData = Object.keys(dailyEventsMap).map((date) => ({
      date: format(parseISO(date), 'dd/MM'),
      count: dailyEventsMap[date],
    }));

    // Performance por profissional
    const doctorPerformanceMap = filteredEvents.reduce((acc, event) => {
      const doctor = event.doctorName || 'Não Atribuído';
      acc[doctor] = (acc[doctor] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const doctorData = Object.keys(doctorPerformanceMap).map((doctor) => ({
      name: doctor,
      value: doctorPerformanceMap[doctor],
    }));

    setReportData({
      totalEvents: filteredEvents.length,
      dailyData,
      doctorData,
    });
  };

  const exportToCSV = () => {
    // Aplica o mesmo filtro do grid
    const [year, month] = filterMonth.split('-').map(Number);
    const startDate = startOfMonth(new Date(year, month - 1));
    const endDate = endOfMonth(new Date(year, month - 1));

    const rows = events
      .filter((event) => {
        if (showAllMonths) return true;
        // Usar data como está (já em horário correto)
        const eventBrasilia = moment(event.start).toDate();
        return eventBrasilia >= startDate && eventBrasilia <= endDate;
      })
      .map((event) => ({
        'Data/Hora': moment(event.start).format('DD/MM/YYYY HH:mm'),
        'Título': event.title,
        'Profissional': event.doctorName || '-',
        'Local': event.location || '-', // NOVO
        'Duração': `${Math.round(
          (moment(event.end).valueOf() - moment(event.start).valueOf()) / (1000 * 60)
        )} min`,
      }));

    if (rows.length === 0) {
      toast.info('Sem dados para exportar.');
      return;
    }

    const csv = [
      Object.keys(rows[0]).join(','),
      ...rows.map((r) => Object.values(r).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `agenda-report-${showAllMonths ? 'todos' : filterMonth}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-gray-800">Relatórios da Agenda</h2>
        <button
          onClick={exportToCSV}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          Exportar CSV
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Filtros</h3>
          <div className="flex items-center">
            <input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              disabled={showAllMonths}
              title={showAllMonths ? 'Desative "Ver todos os meses" para escolher um mês' : ''}
            />
            <label className="ml-4 inline-flex items-center text-sm">
              <input
                type="checkbox"
                checked={showAllMonths}
                onChange={(e) => setShowAllMonths(e.target.checked)}
                className="mr-2"
              />
              Ver todos os meses
            </label>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : reportData ? (
          <div className="space-y-8">
            {/* KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-medium text-blue-800">
                  Total de Eventos {showAllMonths ? '(todos os meses)' : '(mês selecionado)'}
                </p>
                <p className="text-3xl font-bold text-blue-900">{reportData.totalEvents}</p>
              </div>
            </div>

            {/* Eventos Diários */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">
                {showAllMonths ? 'Eventos por Dia (todo o período)' : 'Eventos por Dia (mês)'}
              </h4>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={reportData.dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" name="Eventos" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Performance por Profissional */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">Performance por Profissional</h4>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={reportData.doctorData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={90}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {reportData.doctorData.map((_, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Lista de Eventos */}
            <div className="mt-8">
              <h4 className="text-md font-medium text-gray-900 mb-4">Lista de Eventos</h4>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Data/Hora
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Título
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Profissional
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Local
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Duração
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {events
                      .filter((event) => {
                        if (showAllMonths) return true;
                        const [year, month] = filterMonth.split('-').map(Number);
                        const startDate = startOfMonth(new Date(year, month - 1));
                        const endDate = endOfMonth(new Date(year, month - 1));
                        const eventStart = parseISO(event.start);
                        return eventStart >= startDate && eventStart <= endDate;
                      })
                      .map((event) => (
                        <tr key={event.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {moment(event.start).format('DD/MM/YYYY HH:mm')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{event.title}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{event.doctorName || '-'}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{event.location || '-'}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {Math.round(
                              (moment(event.end).valueOf() - moment(event.start).valueOf()) /
                                (1000 * 60)
                            )}{' '}
                            min
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center p-8 text-gray-600">
            Nenhum dado de relatório disponível {showAllMonths ? 'no período' : 'para o mês selecionado'}.
          </div>
        )}
      </div>
    </div>
  );
};

export default AgendaReports;
