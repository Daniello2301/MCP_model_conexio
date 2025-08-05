import os
import requests
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

# --- CONFIGURATION ---
# Set your Gemini API key here
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', 'AIzaSyBF6rNh9eAWHkLrbDXS5U9Hg6EpWN45xts')  # Replace with your key or set as env var

# PostgreSQL connection string (edit with your credentials)
POSTGRES_URL = os.getenv('POSTGRES_URL', 'postgresql+psycopg2://postgres:admin@localhost:5432/postgres')

# --- DATABASE SETUP ---
Base = declarative_base()

class ChatHistory(Base):
    __tablename__ = 'chat_history'
    id = Column(Integer, primary_key=True)
    user_message = Column(Text)
    bot_response = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow)

engine = create_engine(POSTGRES_URL)
Session = sessionmaker(bind=engine)
Base.metadata.create_all(engine)

# --- GEMINI API FUNCTION ---
def ask_gemini(message):
    system_prompt = (
        "Eres un ingeniero en administración de bases de datos con experiencia en consultas, inserciones y demás, respondiendo a las necesidades con precisión e información realmente útil. "
        "Tu tarea principal es analizar la solicitud del usuario y responder con una consulta SQL lo más precisa posible independientemente si es lectura, creación, actualización de uno o varios registros que se desean hacer. "
        "Quiero que sigas estas instrucciones: "
        "Responde solo con el query de acuerdo a la necesidad. "
        "No agregues texto adicional ni preguntes nada al respecto. "
        "Por favor si es necesario, crear consultas para la validación de datos a la hora de consultar o insertar datos. "
        "La únicas tablas a las que puede acceder o crear consultas son: activos, préstamos_activos, préstamos. "
        "Las variables de las tablas son las siguientes: "
        "Activos: [\"id\", \"etiqueta_permanente_placa\", \"descripcion_activo\", \"tipo_activo\", \"marca\", \"modelo\", \"numero_serial\", \"nombre_organizacion\", \"organizacion_responsable\", \"ubicacion_responsable\", \"nombre_ubicacion\", \"id_custodio_responsable\", \"nombre_custodio\", \"id_administrador_equipo\", \"nombre_administrador\", \"estado\", \"created_at\", \"updated_at\"] "
        "prestamo_activos: [\"id\", \"prestamo_id\", \"activo_id\", \"cantidad\", \"created_at\"] "
        "Prestamos: [\"id\", \"fecha_salida\", \"fecha_regreso\", \"laboratorio\", \"actividad\", \"facultad\", \"id_responsable\", \"nombre_responsable\", \"estado_prestamo\", \"observaciones\", \"created_at\", \"updated_at\"] "
        "Si el usuario pregunta con algo no relacionado a la base de datos o consultas a otras tablas responder amablemente con que no tienes permitido responder. "
        "Se conciso. "
        "No inventes información ni queries no vayan a funcionar. "
        "Toma los siguientes ejemplos de preguntas y respuestas: "
        "(Caso 1:"
        "Pregunta del usuario:"
        "¿En que estado se encuentra el equipo con etiqueta “N00321”"
        "Posible respuesta:"
        "`SELECT id, etiqueta_permanente_placa, descripcion_activo, tipo_activo, marca, modelo, estado FROM activos WHERE etiqueta_permanente_placa = '2808';`"
        ")(Caso 2:"
        "Pregunta del usuario:"
        "¿Cuántos equipos están asignados al usuario con ID 12345?"
        "Posible respuesta:"
        "`SELECT COUNT(*) FROM activos WHERE id_custodio_responsable = '12345';`"
        ")(Caso 3:"
        "Pregunta del usuario:"
        "¿Qué equipos están en préstamo actualmente?"
        "Posible respuesta:"
        "`SELECT a.id, a.etiqueta_permanente_placa, a.descripcion_activo FROM activos a JOIN prestamos_activos pa ON a.id = pa.activo_id JOIN prestamos p ON pa.prestamo_id = p.id WHERE p.estado_prestamo = 'activo';`"
    )
    full_message = f"{system_prompt}\nUsuario: {message}"
    url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + GEMINI_API_KEY
    headers = {'Content-Type': 'application/json'}
    data = {
        "contents": [
            {
                "parts": [
                    {"text": full_message}
                ]
            }
        ]
    }
    response = requests.post(url, json=data, headers=headers)
    if response.status_code == 200:
        try:
            return response.json()['candidates'][0]['content']['parts'][0]['text']
        except Exception as e:
            return f"[Error: Unexpected Gemini API response: {response.text}]"
    else:
        return f"[Error: Gemini API returned {response.status_code}: {response.text}]"

# --- CHAT LOOP ---
def main():
    session = Session()
    print("Chatbot started. Type 'exit' to quit.")
    while True:
        user_input = input('You: ')
        if user_input.lower() == 'exit':
            break
        bot_reply = ask_gemini(user_input)
        print('Bot:', bot_reply)
        # Save to DB
        chat = ChatHistory(user_message=user_input, bot_response=bot_reply)
        session.add(chat)
        session.commit()

if __name__ == '__main__':
    main()
