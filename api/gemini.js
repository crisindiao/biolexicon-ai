export default async function handler(req, res) {
  // Permite apenas POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const { nome, categoria } = req.body || {};
  if (!nome) {
    return res.status(400).json({ error: 'Nome do item é obrigatório' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Chave da API não configurada na Vercel' });
  }

  const prompt = `
Você é um especialista em farmacologia, botânica medicinal e nutrição clínica.
Gere uma ficha educativa em português do Brasil sobre "${nome}" (categoria: ${categoria || 'geral'}).
Responda EXCLUSIVAMENTE em JSON válido, sem markdown e sem crases, seguindo exatamente esta estrutura:
{
  "nome": "${nome}",
  "categoria": "${categoria || 'remedio'}",
  "subtitulo": "Resumo curto da classe ou tipo",
  "tags": ["Tag 1", "Tag 2", "Tag 3"],
  "para_que_serve": "Explicação clara e direta em linguagem simples (2 a 3 frases).",
  "como_usar": "Orientação geral segura de uso ou preparo.",
  "beneficios": ["Benefício 1", "Benefício 2", "Benefício 3"],
  "alerta_seguranca": "Contraindicações, riscos e aviso de que não substitui orientação médica ou farmacêutica."
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    if (!response.ok) {
      return res.status(502).json({ error: 'Falha ao consultar serviço de IA' });
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const ficha = JSON.parse(text);

    return res.status(200).json(ficha);
  } catch (err) {
    return res.status(500).json({ error: 'Não foi possível gerar a ficha agora.' });
  }
}
