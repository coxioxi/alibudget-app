# Build stage: compile the jar with Maven and JDK 25 
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app

# Dependencies first: this layer is cached until pom.xml changes.
COPY pom.xml .
RUN mvn -q dependency:go-offline

# Copy the source code and compile the jar.
COPY src ./src
RUN mvn -q package -DskipTests

# Run stage: run the jar with JDK 25 
FROM eclipse-temurin:25-jre
WORKDIR /app

# Don't run as root inside the container
RUN useradd --system --uid 1001 app
USER app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]