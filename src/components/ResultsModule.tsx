import { useState, useMemo, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { parse, isValid, isBefore, isAfter, differenceInCalendarDays } from "date-fns";
import DateFilterBar, { type DateFilter } from "./DateFilterBar";
import { processData, classifyBase, type ProcessedData, type TechnicianData, type OperatorData } from "@/lib/csvProcessor";
import { Loader2, Filter } from "lucide-react";

interface ResultsModuleProps {
    subModule: string;
    persistedRows?: Record<string, string>[];
    loading?: boolean;
}

interface FinancialRow {
    tecnico_nome: string;
    data: string;
    premiacao: number;
    convocado: number;
    divergencia_estoque: number;
    desconto_estoque: number;
    reincidencia: number;
    reincidencia_desconto: number;
    cliente_sem_atend: number;
    desconto_sem_atend: number;
}

// Function to calculate exact values logic replicating TechnicianFinancials.tsx
const aggFinancials = (financials: FinancialRow[]) => {
    let divEstoque = 0;
    let premiacao = 0;
    let convocado = 0;
    let descEstoque = 0;
    let descReincidencia = 0;
    let descSemAtend = 0;

    financials.forEach(row => {
        divEstoque += (row.divergencia_estoque || 0);
        premiacao += (row.premiacao || 0);
        convocado += (row.convocado || 0);

        descEstoque += (row.premiacao || 0) * ((row.desconto_estoque || 0) / 100);
        descReincidencia += (row.premiacao || 0) * ((row.reincidencia_desconto || 0) / 100);
        descSemAtend += (row.desconto_sem_atend || 0);
    });

    const total = premiacao + convocado;
    const descontos = descEstoque + descReincidencia + descSemAtend;
    const saldo = Math.max(0, parseFloat((total - descontos).toFixed(2)));

    return {
        divEstoque,
        premiacao,
        convocado,
        total,
        descEstoque,
        descReincidencia,
        descSemAtend,
        descontos,
        saldo
    };
};

function computeDiasFolga(porData: Record<string, number>): number {
    const dates = Object.keys(porData)
        .map((d) => parse(d, "dd/MM/yyyy", new Date()))
        .filter((d) => isValid(d))
        .sort((a, b) => a.getTime() - b.getTime());
    if (dates.length < 2) return 0;
    const totalCalendarDays = differenceInCalendarDays(dates[dates.length - 1], dates[0]) + 1;
    return Math.max(0, totalCalendarDays - dates.length);
}

const ResultsModule = ({ subModule, persistedRows, loading }: ResultsModuleProps) => {
    const [dateFilter, setDateFilter] = useState<DateFilter>({ type: "all" });
    const [collabFilter, setCollabFilter] = useState("todos");
    const [financialsData, setFinancialsData] = useState<FinancialRow[]>([]);
    const [loadingFinancials, setLoadingFinancials] = useState(false);

    useEffect(() => {
        const fetchFinancials = async () => {
            setLoadingFinancials(true);
            const { data, error } = await supabase.from("technician_financials").select("*");
            if (!error && data) {
                setFinancialsData(data.map(d => ({
                    tecnico_nome: d.tecnico_nome,
                    data: d.data,
                    premiacao: Number(d.premiacao) || 0,
                    convocado: Number(d.convocado) || 0,
                    divergencia_estoque: Number(d.divergencia_estoque) || 0,
                    desconto_estoque: Number(d.desconto_estoque) || 0,
                    reincidencia: Number(d.reincidencia) || 0,
                    reincidencia_desconto: Number(d.reincidencia_desconto) || 0,
                    cliente_sem_atend: Number(d.cliente_sem_atend) || 0,
                    desconto_sem_atend: Number(d.desconto_sem_atend) || 0,
                })));
            }
            setLoadingFinancials(false);
        };
        fetchFinancials();
    }, []);

    const { processedList, filteredFinancials } = useMemo(() => {
        let raw = persistedRows || [];
        let fins = financialsData;

        if (dateFilter.type !== "all") {
            raw = raw.filter(row => {
                const dateStr = row.DATA || "";
                const d = parse(dateStr, "dd/MM/yyyy", new Date());
                if (!isValid(d)) return true;
                if (dateFilter.rangeFrom) {
                    const from = parse(dateFilter.rangeFrom, "dd/MM/yyyy", new Date());
                    if (isValid(from) && isBefore(d, from)) return false;
                }
                if (dateFilter.rangeTo) {
                    const to = parse(dateFilter.rangeTo, "dd/MM/yyyy", new Date());
                    if (isValid(to) && isAfter(d, to)) return false;
                }
                return true;
            });

            fins = fins.filter(row => {
                const d = parse(row.data, "dd/MM/yyyy", new Date());
                if (!isValid(d)) return true;
                if (dateFilter.rangeFrom) {
                    const from = parse(dateFilter.rangeFrom, "dd/MM/yyyy", new Date());
                    if (isValid(from) && isBefore(d, from)) return false;
                }
                if (dateFilter.rangeTo) {
                    const to = parse(dateFilter.rangeTo, "dd/MM/yyyy", new Date());
                    if (isValid(to) && isAfter(d, to)) return false;
                }
                return true;
            });
        }

        const data = processData(raw);
        let list: (TechnicianData | OperatorData)[] = subModule === "tecnicos" ? data.byTechnician : data.byOperator;

        if (collabFilter !== "todos") {
            list = list.filter(item => {
                const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                return name === collabFilter;
            });
        }

        return { processedList: list, filteredFinancials: fins, data };
    }, [persistedRows, financialsData, dateFilter, collabFilter, subModule]);

    const allDates = useMemo(() => persistedRows?.map(r => r.DATA || "").filter(Boolean) || [], [persistedRows]);
    const allCollabs = useMemo(() => {
        if (!persistedRows) return [];
        const temp = processData(persistedRows);
        const list = subModule === "tecnicos" ? temp.byTechnician : temp.byOperator;
        return list.map(item => 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador).sort();
    }, [persistedRows, subModule]);

    if (loading || loadingFinancials) {
        return (
            <div className="flex px-4 py-8 justify-center items-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const formatCurrency = (val: number) => {
        if (val === 0) return 'R$ -';
        return `R$ ${val.toFixed(2).replace('.', ',')}`;
    };

    return (
        <div className="space-y-6 w-full pb-10 fade-in">
            <div className="bg-card p-6 rounded-lg shadow-sm border border-border">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <h2 className="text-2xl font-bold text-foreground">
                        📊 Resultados Mensais - {subModule === "tecnicos" ? "Técnicos" : "Operadores"}
                    </h2>
                </div>

                <div className="flex flex-col gap-4 mb-6">
                    <DateFilterBar dates={allDates} filter={dateFilter} onFilterChange={setDateFilter} />

                    <div className="flex items-center gap-2 bg-secondary/50 p-2 rounded-lg border border-border w-max max-w-full">
                        <Filter className="h-4 w-4 text-primary ml-1 shrink-0" />
                        <select
                            value={collabFilter}
                            onChange={(e) => setCollabFilter(e.target.value)}
                            className="bg-transparent border-none text-sm font-medium text-foreground focus:ring-0 outline-none pr-8 py-1 truncate min-w-[200px]"
                        >
                            <option value="todos">Todos os Colaboradores</option>
                            {allCollabs.map(collab => (
                                <option key={collab} value={collab}>{collab}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="mt-6 bg-background rounded-lg border border-border overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-[11px] sm:text-[12px] border-collapse min-w-[1400px]">
                            <thead>
                                <tr className="bg-primary/5 text-primary border-y border-border">
                                    <th className="p-2 text-left font-semibold border-r border-border">COLABORADOR</th>
                                    <th className="p-2 text-center font-semibold border-r border-border leading-tight">DIAS<br />TRAB.</th>
                                    <th className="p-2 text-center font-semibold border-r border-border">FOLGAS</th>
                                    <th className="p-2 text-center font-semibold border-r border-border">ESTRUTURA</th>
                                    <th className="p-2 text-center font-semibold border-r border-border leading-tight">NÃO<br />ESTRUT.</th>
                                    <th className="p-2 text-center font-semibold border-r border-border bg-primary/10">TOTAL<br />GERAL</th>
                                    <th className="p-2 text-center font-semibold border-r border-border">MÉDIA</th>
                                    <th className="p-2 text-center font-semibold border-r border-border leading-tight">DIVERGÊNCIA<br />ESTOQUE</th>
                                    <th className="p-2 text-center font-semibold border-r border-border text-emerald-600 bg-emerald-50 leading-tight">VALOR<br />PREMIAÇÃO</th>
                                    <th className="p-2 text-center font-semibold border-r border-border text-emerald-600 bg-emerald-50">CONVOCADOS</th>
                                    <th className="p-2 text-center font-semibold border-r border-border text-emerald-700 bg-emerald-100">TOTAL</th>
                                    <th className="p-2 text-center font-semibold border-r border-border text-muted-foreground leading-tight">PAGO AJUDA<br />DE CUSTO</th>
                                    <th className="p-2 text-center font-semibold border-r border-border text-red-500 bg-red-50/50 hover:bg-red-50 leading-tight">DESCONTO<br />ESTOQUE</th>
                                    <th className="p-2 text-center font-semibold border-r border-border text-red-500 bg-red-50/50 hover:bg-red-50 leading-tight">DESCONTO<br />REINCIDÊNCIA</th>
                                    <th className="p-2 text-center font-semibold border-r border-border text-red-500 bg-red-50/50 hover:bg-red-50 leading-tight">DESCONTO CLI.<br />SEM ATEND.</th>
                                    <th className="p-2 text-center font-bold bg-primary/10 text-primary leading-tight">SALDO<br />A PAGAR</th>
                                </tr>
                            </thead>
                            <tbody>
                                {processedList.length > 0 ? (
                                    <>
                                        {processedList.map((item, index) => {
                                            const collabName = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                            const folgas = computeDiasFolga(item.porData);

                                            const myFinancials = filteredFinancials.filter(f => f.tecnico_nome === collabName);
                                            const { divEstoque, premiacao, convocado, total, descEstoque, descReincidencia, descSemAtend, saldo } = aggFinancials(myFinancials);

                                            return (
                                                <tr key={index} className="border-b border-border hover:bg-muted/30 transition-colors">
                                                    <td className="p-2 text-left font-semibold text-foreground border-r border-border whitespace-nowrap">{collabName}</td>
                                                    <td className="p-2 text-center text-muted-foreground border-r border-border">{item.totalDias}</td>
                                                    <td className="p-2 text-center text-muted-foreground border-r border-border">{folgas > 0 ? folgas : '-'}</td>
                                                    <td className="p-2 text-center text-foreground border-r border-border">{item.estrutural}</td>
                                                    <td className="p-2 text-center text-foreground border-r border-border">{item.naoEstrutural}</td>
                                                    <td className="p-2 text-center font-semibold text-foreground border-r border-border bg-primary/5">{item.total}</td>
                                                    <td className="p-2 text-center text-foreground border-r border-border">{item.mediaPorDia}</td>

                                                    <td className="p-2 text-center text-foreground border-r border-border whitespace-nowrap">{divEstoque > 0 ? formatCurrency(divEstoque) : '-'}</td>
                                                    <td className="p-2 text-center text-foreground border-r border-border bg-emerald-50 whitespace-nowrap">{formatCurrency(premiacao)}</td>
                                                    <td className="p-2 text-center text-foreground border-r border-border bg-emerald-50 whitespace-nowrap">{formatCurrency(convocado)}</td>
                                                    <td className="p-2 text-center font-semibold text-foreground border-r border-border bg-emerald-100/60 whitespace-nowrap">{formatCurrency(total)}</td>
                                                    <td className="p-2 text-center text-muted-foreground border-r border-border whitespace-nowrap">R$ -</td>
                                                    <td className="p-2 text-center text-red-600 border-r border-border bg-red-50/20 whitespace-nowrap">{descEstoque > 0 ? formatCurrency(descEstoque) : '-'}</td>
                                                    <td className="p-2 text-center text-red-600 border-r border-border bg-red-50/20 whitespace-nowrap">{descReincidencia > 0 ? formatCurrency(descReincidencia) : '-'}</td>
                                                    <td className="p-2 text-center text-red-600 border-r border-border bg-red-50/20 whitespace-nowrap">{descSemAtend > 0 ? formatCurrency(descSemAtend) : '-'}</td>
                                                    <td className="p-2 text-center font-bold text-foreground bg-primary/10 whitespace-nowrap">{formatCurrency(saldo)}</td>
                                                </tr>
                                            );
                                        })}
                                        <tr className="bg-[#00FF00] border-t-2 border-[#009900] font-semibold text-black uppercase">
                                            <td className="p-2 text-right border-r border-[#009900]">TOTAL GERAL</td>
                                            <td className="p-2 text-center border-r border-[#009900]">{Math.max(...processedList.map(item => item.totalDias), 0)}</td>
                                            <td className="p-2 text-center border-r border-[#009900]">0</td>
                                            <td className="p-2 text-center border-r border-[#009900]">{processedList.reduce((acc, item) => acc + item.estrutural, 0)}</td>
                                            <td className="p-2 text-center border-r border-[#009900]">{processedList.reduce((acc, item) => acc + item.naoEstrutural, 0)}</td>
                                            <td className="p-2 text-center border-r border-[#009900] font-bold">{processedList.reduce((acc, item) => acc + item.total, 0)}</td>
                                            <td className="p-2 text-center border-r border-[#009900]">{processedList.reduce((acc, item) => acc + parseInt(item.mediaPorDia || "0", 10), 0)}</td>
                                            <td className="p-2 text-center border-r border-[#009900] whitespace-nowrap">
                                                {formatCurrency(processedList.reduce((acc, item) => {
                                                    const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                                    return acc + aggFinancials(filteredFinancials.filter(f => f.tecnico_nome === name)).divEstoque;
                                                }, 0))}
                                            </td>
                                            <td className="p-2 text-center border-r border-[#009900] whitespace-nowrap">
                                                {formatCurrency(processedList.reduce((acc, item) => {
                                                    const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                                    return acc + aggFinancials(filteredFinancials.filter(f => f.tecnico_nome === name)).premiacao;
                                                }, 0))}
                                            </td>
                                            <td className="p-2 text-center border-r border-[#009900] whitespace-nowrap">
                                                {formatCurrency(processedList.reduce((acc, item) => {
                                                    const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                                    return acc + aggFinancials(filteredFinancials.filter(f => f.tecnico_nome === name)).convocado;
                                                }, 0))}
                                            </td>
                                            <td className="p-2 text-center border-r border-[#009900] whitespace-nowrap font-bold">
                                                {formatCurrency(processedList.reduce((acc, item) => {
                                                    const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                                    return acc + aggFinancials(filteredFinancials.filter(f => f.tecnico_nome === name)).total;
                                                }, 0))}
                                            </td>
                                            <td className="p-2 text-center border-r border-[#009900] whitespace-nowrap text-red-900">R$ -</td>
                                            <td className="p-2 text-center border-r border-[#009900] whitespace-nowrap text-red-900">
                                                {formatCurrency(processedList.reduce((acc, item) => {
                                                    const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                                    return acc + aggFinancials(filteredFinancials.filter(f => f.tecnico_nome === name)).descEstoque;
                                                }, 0))}
                                            </td>
                                            <td className="p-2 text-center border-r border-[#009900] whitespace-nowrap text-red-900">
                                                {formatCurrency(processedList.reduce((acc, item) => {
                                                    const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                                    return acc + aggFinancials(filteredFinancials.filter(f => f.tecnico_nome === name)).descReincidencia;
                                                }, 0))}
                                            </td>
                                            <td className="p-2 text-center border-r border-[#009900] whitespace-nowrap text-red-900">
                                                {formatCurrency(processedList.reduce((acc, item) => {
                                                    const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                                    return acc + aggFinancials(filteredFinancials.filter(f => f.tecnico_nome === name)).descSemAtend;
                                                }, 0))}
                                            </td>
                                            <td className="p-2 text-center whitespace-nowrap font-bold">
                                                {formatCurrency(processedList.reduce((acc, item) => {
                                                    const name = 'tecnico' in item ? (item as TechnicianData).tecnico : (item as OperatorData).operador;
                                                    return acc + aggFinancials(filteredFinancials.filter(f => f.tecnico_nome === name)).saldo;
                                                }, 0))}
                                            </td>
                                        </tr>
                                    </>
                                ) : (
                                    <tr>
                                        <td colSpan={16} className="p-4 text-center text-muted-foreground italic">
                                            Nenhum resultado encontrado para o período selecionado.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ResultsModule;
