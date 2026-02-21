import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const getAllowedOrigin = (req: Request): string => {
  const origin = req.headers.get("Origin") || "";
  const allowedPatterns = [
    "lovableproject.com",
    "lovable.app",
    "lovable.dev",
    "localhost",
    "web.app",
    "firebaseapp.com",
  ];
  if (allowedPatterns.some((p) => origin.includes(p))) return origin;
  const siteUrl = Deno.env.get("SITE_URL");
  if (siteUrl && origin.startsWith(siteUrl)) return origin;
  return "";
};

const getCorsHeaders = (req: Request) => {
  const allowed = getAllowedOrigin(req) || "*";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  };
};

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller is admin
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller } } = await adminClient.auth.getUser(token);
    if (!caller) {
      return new Response(JSON.stringify({ error: "Não autenticado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: callerRole } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .eq("role", "admin")
      .single();

    if (!callerRole) {
      return new Response(JSON.stringify({ error: "Sem permissão" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, ...payload } = await req.json();

    if (action === "create") {
      const { email, password, full_name, tecnico_nome, role } = payload;

      const { data: newUser, error: createErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      });

      if (createErr) {
        console.error("User creation error:", createErr);
        return new Response(JSON.stringify({ error: "Erro ao criar usuário. Verifique os dados informados." }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Wait for trigger to create profile, then update it (retry up to 5 times)
      let profileUpdated = false;
      for (let attempt = 0; attempt < 5; attempt++) {
        const { error: updateErr, count } = await adminClient
          .from("profiles")
          .update({ tecnico_nome, full_name })
          .eq("user_id", newUser.user.id);
        if (!updateErr) {
          profileUpdated = true;
          break;
        }
        await delay(400);
      }

      // Fallback: upsert profile directly if trigger didn't create it
      if (!profileUpdated) {
        await adminClient
          .from("profiles")
          .upsert({
            user_id: newUser.user.id,
            full_name,
            tecnico_nome,
            email,
          });
      }

      // Set role (upsert to avoid conflict if trigger or other process created it)
      await adminClient
        .from("user_roles")
        .upsert(
          { user_id: newUser.user.id, role: role || "tecnico" },
          { onConflict: "user_id,role" }
        );

      return new Response(JSON.stringify({ user: newUser.user }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "update") {
      const { user_id, full_name, tecnico_nome, role, password } = payload;

      await adminClient
        .from("profiles")
        .update({ full_name, tecnico_nome })
        .eq("user_id", user_id);

      // Upsert role
      await adminClient
        .from("user_roles")
        .upsert({ user_id, role: role || "tecnico" }, { onConflict: "user_id,role" });

      // If different role, delete old ones
      if (role) {
        await adminClient
          .from("user_roles")
          .delete()
          .eq("user_id", user_id)
          .neq("role", role);
      }

      if (password) {
        await adminClient.auth.admin.updateUserById(user_id, { password });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete") {
      const { user_id } = payload;
      await adminClient.auth.admin.deleteUser(user_id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "list") {
      const { data: profiles } = await adminClient
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      const { data: roles } = await adminClient
        .from("user_roles")
        .select("*");

      const users = (profiles || []).map((p: any) => ({
        ...p,
        role: roles?.find((r: any) => r.user_id === p.user_id)?.role || "tecnico",
      }));

      return new Response(JSON.stringify({ users }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Ação inválida" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("User management error:", err);
    return new Response(JSON.stringify({ error: "Erro ao processar solicitação. Tente novamente." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
