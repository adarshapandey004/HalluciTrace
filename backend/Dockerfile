FROM node:24
WORKDIR /usr/app
RUN curl -fsSL https://grft.dev/get/gg -o /tmp/install-gg && sh /tmp/install-gg && dpkg -i gg.deb && rm gg.deb
COPY index.js package.json ./
EXPOSE 80
CMD ["gg","./package.json"]
