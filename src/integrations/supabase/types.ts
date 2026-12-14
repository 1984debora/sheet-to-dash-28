export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      contas_moveis: {
        Row: {
          created_at: string
          email: string
          email_recuperacao: string | null
          equipamento_id: string | null
          id: string
          observacoes: string | null
          pin: string | null
          senha: string | null
          telefone_2fa: string | null
          vinculado_em: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          email_recuperacao?: string | null
          equipamento_id?: string | null
          id?: string
          observacoes?: string | null
          pin?: string | null
          senha?: string | null
          telefone_2fa?: string | null
          vinculado_em?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          email_recuperacao?: string | null
          equipamento_id?: string | null
          id?: string
          observacoes?: string | null
          pin?: string | null
          senha?: string | null
          telefone_2fa?: string | null
          vinculado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contas_moveis_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: true
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      equipamentos: {
        Row: {
          armazenamento_capacidade: string | null
          armazenamento_tipo: string | null
          conexao: string | null
          created_at: string
          data_compra: string | null
          endereco_ip: string | null
          enviado_patrimonio_em: string | null
          enviado_patrimonio_por: string | null
          garantia_ate: string | null
          id: string
          localizacao_id: string | null
          marca: string | null
          modelo: string | null
          motivo_patrimonio: string | null
          numero_serie: string | null
          observacoes: string | null
          patrimonio: string
          processador: string | null
          ram_capacidade: string | null
          ram_tipo: string | null
          segunda_tela: boolean
          segunda_tela_patrimonio: string | null
          segunda_tela_serie: string | null
          sistema_operacional: string | null
          status: string
          tipo: string
          updated_at: string
          usuario_responsavel: string | null
        }
        ComputedFields: never
        Insert: {
          armazenamento_capacidade?: string | null
          armazenamento_tipo?: string | null
          conexao?: string | null
          created_at?: string
          data_compra?: string | null
          endereco_ip?: string | null
          enviado_patrimonio_em?: string | null
          enviado_patrimonio_por?: string | null
          garantia_ate?: string | null
          id?: string
          localizacao_id?: string | null
          marca?: string | null
          modelo?: string | null
          motivo_patrimonio?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          patrimonio: string
          processador?: string | null
          ram_capacidade?: string | null
          ram_tipo?: string | null
          segunda_tela?: boolean
          segunda_tela_patrimonio?: string | null
          segunda_tela_serie?: string | null
          sistema_operacional?: string | null
          status?: string
          tipo: string
          updated_at?: string
          usuario_responsavel?: string | null
        }
        Update: {
          armazenamento_capacidade?: string | null
          armazenamento_tipo?: string | null
          conexao?: string | null
          created_at?: string
          data_compra?: string | null
          endereco_ip?: string | null
          enviado_patrimonio_em?: string | null
          enviado_patrimonio_por?: string | null
          garantia_ate?: string | null
          id?: string
          localizacao_id?: string | null
          marca?: string | null
          modelo?: string | null
          motivo_patrimonio?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          patrimonio?: string
          processador?: string | null
          ram_capacidade?: string | null
          ram_tipo?: string | null
          segunda_tela?: boolean
          segunda_tela_patrimonio?: string | null
          segunda_tela_serie?: string | null
          sistema_operacional?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          usuario_responsavel?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipamentos_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "localizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_movimentos: {
        Row: {
          created_at: string
          equipamento_id: string
          id: string
          registrado_por: string | null
          status_anterior: string | null
          status_novo: string | null
          tipo: string
          usuario: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          equipamento_id: string
          id?: string
          registrado_por?: string | null
          status_anterior?: string | null
          status_novo?: string | null
          tipo: string
          usuario?: string | null
        }
        Update: {
          created_at?: string
          equipamento_id?: string
          id?: string
          registrado_por?: string | null
          status_anterior?: string | null
          status_novo?: string | null
          tipo?: string
          usuario?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_movimentos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_usuarios: {
        Row: {
          equipamento_id: string
          fim: string | null
          id: string
          inicio: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          equipamento_id: string
          fim?: string | null
          id?: string
          inicio?: string
          usuario: string
        }
        Update: {
          equipamento_id?: string
          fim?: string | null
          id?: string
          inicio?: string
          usuario?: string
        }
        Relationships: [
          {
            foreignKeyName: "historico_usuarios_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      localizacoes: {
        Row: {
          created_at: string
          id: string
          nome: string
          setor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          setor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          setor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "localizacoes_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      manutencoes: {
        Row: {
          created_at: string
          custo: number | null
          data: string
          descricao: string
          equipamento_id: string
          id: string
          registrado_por: string | null
          status: string
          tecnico: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo?: number | null
          data?: string
          descricao: string
          equipamento_id: string
          id?: string
          registrado_por?: string | null
          status?: string
          tecnico?: string | null
          tipo?: string
        }
        Update: {
          created_at?: string
          custo?: number | null
          data?: string
          descricao?: string
          equipamento_id?: string
          id?: string
          registrado_por?: string | null
          status?: string
          tecnico?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "manutencoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes: {
        Row: {
          created_at: string
          data: string
          destino_localizacao_id: string | null
          equipamento_id: string
          id: string
          motivo: string | null
          origem_localizacao_id: string | null
          registrado_por: string | null
          usuario_anterior: string | null
          usuario_novo: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: string
          destino_localizacao_id?: string | null
          equipamento_id: string
          id?: string
          motivo?: string | null
          origem_localizacao_id?: string | null
          registrado_por?: string | null
          usuario_anterior?: string | null
          usuario_novo?: string | null
        }
        Update: {
          created_at?: string
          data?: string
          destino_localizacao_id?: string | null
          equipamento_id?: string
          id?: string
          motivo?: string | null
          origem_localizacao_id?: string | null
          registrado_por?: string | null
          usuario_anterior?: string | null
          usuario_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_destino_localizacao_id_fkey"
            columns: ["destino_localizacao_id"]
            isOneToOne: false
            referencedRelation: "localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_origem_localizacao_id_fkey"
            columns: ["origem_localizacao_id"]
            isOneToOne: false
            referencedRelation: "localizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      setor_acessos: {
        Row: {
          anydesk: string | null
          criado_por: string
          email: string | null
          gerente_adm: string | null
          hostname: string
          id: string
          segredos_cifrados: string
          setor_id: string
          ultima_alteracao: string
          usuario: string | null
        }
        ComputedFields: never
        Insert: {
          anydesk?: string | null
          criado_por?: string
          email?: string | null
          gerente_adm?: string | null
          hostname: string
          id?: string
          segredos_cifrados: string
          setor_id: string
          ultima_alteracao?: string
          usuario?: string | null
        }
        Update: {
          anydesk?: string | null
          criado_por?: string
          email?: string | null
          gerente_adm?: string | null
          hostname?: string
          id?: string
          segredos_cifrados?: string
          setor_id?: string
          ultima_alteracao?: string
          usuario?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "setor_acessos_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      setor_aplicativos: {
        Row: {
          created_at: string
          fornecedor: string | null
          id: string
          nome: string
          observacoes: string | null
          setor_id: string
          ultima_atualizacao: string | null
          versao: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fornecedor?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          setor_id: string
          ultima_atualizacao?: string | null
          versao?: string | null
        }
        Update: {
          created_at?: string
          fornecedor?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          setor_id?: string
          ultima_atualizacao?: string | null
          versao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "setor_aplicativos_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      setor_usuarios: {
        Row: {
          anydesk: string | null
          celular: string | null
          computador: string | null
          created_at: string
          email: string | null
          id: string
          nome: string
          senha: string | null
          senha_anydesk: string | null
          setor_id: string
        }
        ComputedFields: never
        Insert: {
          anydesk?: string | null
          celular?: string | null
          computador?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome: string
          senha?: string | null
          senha_anydesk?: string | null
          setor_id: string
        }
        Update: {
          anydesk?: string | null
          celular?: string | null
          computador?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          senha?: string | null
          senha_anydesk?: string | null
          setor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "setor_usuarios_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      setores: {
        Row: {
          categoria: string
          created_at: string
          endereco: string | null
          id: string
          nome: string
          observacoes: string | null
          usa_scanner: boolean
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          endereco?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          usa_scanner?: boolean
        }
        Update: {
          categoria?: string
          created_at?: string
          endereco?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          usa_scanner?: boolean
        }
        Relationships: []
      }
      suprimento_movimentos: {
        Row: {
          created_at: string
          destino: string | null
          equipamento_id: string | null
          id: string
          quantidade: number
          registrado_por: string | null
          suprimento_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destino?: string | null
          equipamento_id?: string | null
          id?: string
          quantidade: number
          registrado_por?: string | null
          suprimento_id: string
          tipo: string
        }
        Update: {
          created_at?: string
          destino?: string | null
          equipamento_id?: string | null
          id?: string
          quantidade?: number
          registrado_por?: string | null
          suprimento_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "suprimento_movimentos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suprimento_movimentos_suprimento_id_fkey"
            columns: ["suprimento_id"]
            isOneToOne: false
            referencedRelation: "suprimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      suprimentos: {
        Row: {
          categoria: string
          condicao: string
          created_at: string
          especificacao: string | null
          id: string
          minimo: number
          nome: string
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          condicao?: string
          created_at?: string
          especificacao?: string | null
          id?: string
          minimo?: number
          nome: string
          quantidade?: number
        }
        Update: {
          categoria?: string
          condicao?: string
          created_at?: string
          especificacao?: string | null
          id?: string
          minimo?: number
          nome?: string
          quantidade?: number
        }
        Relationships: []
      }
      termos: {
        Row: {
          assinado_em: string | null
          assinatura: string | null
          created_at: string
          criado_por: string | null
          dados: NonNullable<Json>
          equipamento_id: string
          id: string
          status: string
          tipo: string
          token: string
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          assinatura?: string | null
          created_at?: string
          criado_por?: string | null
          dados: NonNullable<Json>
          equipamento_id: string
          id?: string
          status?: string
          tipo?: string
          token?: string
        }
        Update: {
          assinado_em?: string | null
          assinatura?: string | null
          created_at?: string
          criado_por?: string | null
          dados?: NonNullable<Json>
          equipamento_id?: string
          id?: string
          status?: string
          tipo?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "termos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_definir_admin: {
        Args: { _admin: boolean; _user_id: string }
        Returns: undefined
      }
      admin_definir_papel: {
        Args: { _papel: string; _user_id: string }
        Returns: undefined
      }
      admin_listar_equipe: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          id: string
          papel: string
          ultimo_acesso: string
        }[]
      }
      admin_redefinir_senha: {
        Args: { _senha: string; _user_id: string }
        Returns: undefined
      }
      assinar_termo_publico: {
        Args: { _assinatura: string; _token: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      membro_equipe: { Args: Record<PropertyKey, never>; Returns: boolean }
      meu_papel: { Args: Record<PropertyKey, never>; Returns: string }
      pode_editar: { Args: Record<PropertyKey, never>; Returns: boolean }
      termo_publico: { Args: { _token: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "user" | "tecnico"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "tecnico"],
    },
  },
} as const
