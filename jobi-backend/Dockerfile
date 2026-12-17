# Etapa 1: Compilación del backend
FROM eclipse-temurin:25-jdk AS build

WORKDIR /app

COPY . .

RUN chmod +x mvnw

RUN ./mvnw clean package -DskipTests

# Etapa 2: Ejecución del backend
FROM eclipse-temurin:25-jre

WORKDIR /app

COPY --from=build /app/target/jobi-backend-0.0.1-SNAPSHOT.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-Xms64m", "-Xmx256m", "-jar", "app.jar"]
