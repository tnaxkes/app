import { supabase } from "../lib/supabaseClient";

export default function TestWrite() {
  const handleTestWrite = async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        alert("Сначала войди");
        return;
      }

      const today = new Date().toISOString().split("T")[0];
      
      const { error } = await supabase
        .from('daily_checkins')
        .upsert({
          user_id: user.id,
          day: today,
          answers: { test: true },
          notes: { useful: "test" },
          scores: {
            overall: 50,
            mental: 50,
            productivity: 50,
            sport: 50,
            study: 50,
            state: "норма"
          }
        });

      if (error) throw error;

      alert("ОК, записано");
    } catch (error) {
      console.error("Ошибка при записи:", error);
      alert("Ошибка");
    }
  };

  return (
    <div className="p-4 flex justify-center">
      <button
        onClick={handleTestWrite}
        className="px-6 py-3 bg-primary text-black font-bold rounded-xl hover:opacity-90 transition-opacity"
      >
        Тест: записать день
      </button>
    </div>
  );
}
