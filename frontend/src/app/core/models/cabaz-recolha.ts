export interface CabazRecolha {
  id: number;
  userId: number;
  username: string;
  lojaInsigniaId: number;
  insignia: string;
  loja: string;
  semana: string;
  cabazSemanalId?: number | null;
  codigoArtigo: string;
  descricaoArtigo?: string;
  descricaoArtigoConcorrente?: string;
  precoRegular: number | null;
  precoPromocao: number | null;
  precoConvertido: number | null;
  precoPromoConvertido: number | null;
  temPromocao: boolean;
  recolhido: boolean;
  semEtiqueta: boolean;
  pesoVariavel: boolean;
  dataRecolha: string;
  diaRecolha: string;
  tipoMarca: string;
  conteudoLiquido: string;
  umv: string;
  pack: string;
  observacoes: string;
}
